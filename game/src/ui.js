// ui.js — rendering and input for Moonlit Menagerie. Caches the four painted
// panel variants (original/twin x plain/prism) offscreen, composites found
// markers, hint flashes and miss ripples each frame, and wires mouse,
// keyboard, buttons, the atlas map and synthesized sound.

import { MODES, DIFFS_PER_SCENE, ledger } from './scenes.js';
import { paintPanel } from './paint.js';
import { ATLAS, Hunt, freshProgress, totalStars, formatClock } from './engine.js';

const $ = (id) => document.getElementById(id);
const canvasA = $('panel-a');
const canvasB = $('panel-b');
const PW = canvasA.width;
const PH = canvasA.height;

let progress = loadProgress();
let hunt = new Hunt(0, 'tour');
let panelCache = null;
let soundOn = true;
let audioCtx = null;
let settled = false;

function loadProgress() {
  try {
    const raw = localStorage.getItem('moonlit-menagerie-progress');
    if (raw) {
      const p = JSON.parse(raw);
      if (Array.isArray(p.stars) && p.stars.length === ATLAS.length) return p;
    }
  } catch { /* private mode: play without saving */ }
  return freshProgress();
}

function saveProgress() {
  try { localStorage.setItem('moonlit-menagerie-progress', JSON.stringify(progress)); } catch { /* ignore */ }
}

// --- Sound: tiny synthesized chimes, no audio files -----------------------
function tone(freq, dur, type = 'sine', gain = 0.12, when = 0) {
  if (!soundOn) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const t = audioCtx.currentTime + when;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g).connect(audioCtx.destination);
    osc.start(t);
    osc.stop(t + dur);
  } catch { /* audio unavailable */ }
}
const sfx = {
  found: () => { tone(880, 0.16); tone(1318, 0.22, 'sine', 0.1, 0.07); },
  miss: () => tone(196, 0.22, 'triangle', 0.14),
  hint: () => tone(1046, 0.18, 'sine', 0.08),
  peep: () => { tone(659, 0.3, 'sine', 0.05); tone(987, 0.3, 'sine', 0.05, 0.05); tone(1318, 0.34, 'sine', 0.05, 0.1); },
  clear: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, 'sine', 0.11, i * 0.11)),
  fail: () => [392, 330, 262].forEach((f, i) => tone(f, 0.3, 'triangle', 0.11, i * 0.14)),
};

// --- Panel cache ----------------------------------------------------------
function buildPanelCache() {
  const make = (twin, prism) => {
    const c = document.createElement('canvas');
    c.width = PW; c.height = PH;
    paintPanel(c.getContext('2d'), hunt.scene, PW, PH, twin, prism);
    return c;
  };
  panelCache = {
    a: make(false, 0), b: make(true, 0),
    aPrism: make(false, 1), bPrism: make(true, 1),
  };
}

function drawMarker(ctx, d, now) {
  const x = d.x * PW;
  const y = d.y * PH;
  const r = Math.max(30, d.r * PW * 0.78);
  const pulse = 1 + 0.05 * Math.sin(now / 240);
  ctx.save();
  // Dark halo under the ring so markers never blend into dense clusters,
  // then the teal ring, then a bright white outer edge.
  ctx.beginPath(); ctx.arc(x, y, r * pulse + 5, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(6,10,28,0.75)'; ctx.lineWidth = 13; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, r * pulse, 0, Math.PI * 2);
  ctx.strokeStyle = '#06d6a0'; ctx.lineWidth = 8; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, r * pulse + 7, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 3.5; ctx.stroke();
  // Tick badge at the ring's top-right.
  const bx = x + r * 0.72; const by = y - r * 0.72;
  ctx.beginPath(); ctx.arc(bx, by, 13, 0, Math.PI * 2);
  ctx.fillStyle = '#06d6a0'; ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(bx - 6, by); ctx.lineTo(bx - 1.5, by + 5); ctx.lineTo(bx + 7, by - 5);
  ctx.strokeStyle = '#06352a'; ctx.lineWidth = 3.5; ctx.lineCap = 'round'; ctx.stroke();
  ctx.restore();
}

function drawPanel(canvas, isTwin, now) {
  const ctx = canvas.getContext('2d');
  const img = hunt.peeping
    ? (isTwin ? panelCache.bPrism : panelCache.aPrism)
    : (isTwin ? panelCache.b : panelCache.a);
  ctx.drawImage(img, 0, 0);
  if (hunt.peeping) {
    // In-canvas signature banner so the mechanic reads at a glance.
    ctx.save();
    ctx.fillStyle = 'rgba(11,10,36,0.82)';
    const label = isTwin ? 'PRISM PEEP — differences catch the rainbow' : 'PRISM PEEP';
    ctx.font = '900 21px "Segoe UI", system-ui, sans-serif';
    const w = ctx.measureText(label).width + 34;
    const x = (PW - w) / 2;
    ctx.beginPath(); ctx.roundRect(x, 12, w, 38, 19); ctx.fill();
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#ef476f'); grad.addColorStop(0.5, '#ffd166'); grad.addColorStop(1, '#4cc9f0');
    ctx.strokeStyle = grad; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, PW / 2, 32);
    ctx.restore();
  }
  for (const i of hunt.found) drawMarker(ctx, hunt.scene.diffs[i], now);
  // Hint: pulsing quadrant frame around the hinted difference.
  if (hunt.hintDiff >= 0 && now < hunt.hintUntil) {
    const d = hunt.scene.diffs[hunt.hintDiff];
    const qw = PW / 2; const qh = PH / 2;
    const qx = d.x < 0.5 ? 0 : qw;
    const qy = d.y < 0.5 ? 0 : qh;
    ctx.save();
    ctx.strokeStyle = `rgba(255,209,102,${0.55 + 0.3 * Math.sin(now / 130)})`;
    ctx.lineWidth = 5; ctx.setLineDash([18, 12]);
    ctx.strokeRect(qx + 5, qy + 5, qw - 10, qh - 10);
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,209,102,0.08)';
    ctx.fillRect(qx, qy, qw, qh);
    ctx.font = '900 19px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#ffd166'; ctx.textAlign = 'center';
    ctx.fillText('HINT — this quarter', qx + qw / 2, qy + 30);
    ctx.restore();
  }
  // Miss ripple.
  const ev = hunt.lastEvent;
  if (ev && ev.type === 'miss' && now - ev.at < 550) {
    const t = (now - ev.at) / 550;
    ctx.save();
    ctx.beginPath(); ctx.arc(ev.x * PW, ev.y * PH, 12 + t * 34, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(239,71,111,${1 - t})`; ctx.lineWidth = 5; ctx.stroke();
    ctx.restore();
  }
}

// --- HUD ------------------------------------------------------------------
function refreshHud() {
  const s = hunt.scene;
  $('scene-name').textContent = s.spec.name;
  $('scene-meta').textContent =
    `Scene ${s.index + 1}/${ATLAS.length} · ${s.tier.name} · par ${formatClock(hunt.par)} · ${hunt.mode.name}`;
  $('found-count').textContent = `${hunt.found.size} found`;
  $('remain-count').textContent = `${hunt.remain} remain`;
  const pips = $('pips');
  pips.innerHTML = '';
  for (let i = 0; i < DIFFS_PER_SCENE; i++) {
    const pip = document.createElement('span');
    pip.className = 'pip' + (i < hunt.found.size ? ' on' : '');
    pips.appendChild(pip);
  }
  const clock = hunt.timeLeft === Infinity ? hunt.elapsed : hunt.timeLeft;
  $('clock').textContent = formatClock(clock);
  $('clock').style.color = hunt.timeLeft !== Infinity && hunt.timeLeft < 15 ? '#ef476f' : '#fff';
  const frac = hunt.timeLeft === Infinity
    ? Math.max(0, 1 - hunt.elapsed / (hunt.par * 2))
    : Math.max(0, hunt.timeLeft / (hunt.mode.id === 'sprint' ? 90 : hunt.par * 1.6));
  $('timer-fill').style.width = `${Math.round(frac * 100)}%`;
  $('hearts').innerHTML = hunt.hearts === Infinity
    ? '<span style="color:#8be9fd">∞ zen</span>'
    : [0, 1, 2].map((i) => `<span class="${i < hunt.hearts ? '' : 'lost'}">♥</span>`).join('');
  $('score').textContent = `Score ${hunt.score}`;
  $('combo').textContent = `Combo ×${hunt.combo}${hunt.bestCombo > 1 ? ` (best ×${hunt.bestCombo})` : ''}`;
  $('hints-left').textContent = hunt.hintsLeft > 90 ? '∞' : `×${hunt.hintsLeft}`;
  $('peeps-left').textContent = hunt.peepsLeft === Infinity ? '' : `×${hunt.peepsLeft}`;
  $('btn-peep').classList.toggle('held', hunt.peeping);
  $('btn-peep').disabled = hunt.mode.id === 'forged';
  $('btn-peep').title = hunt.mode.id === 'forged'
    ? 'Forged Twin: the prism refuses a forged postcard' : 'Hold for Prism Peep';
  const stars = totalStars(progress);
  $('star-total').textContent = `${stars}/${ATLAS.length * 3}`;
  $('atlas-stars').textContent = `${stars}/${ATLAS.length * 3} ★`;
  document.querySelectorAll('#modes button').forEach((b) => {
    b.classList.toggle('active', b.dataset.mode === hunt.mode.id);
  });
  document.querySelectorAll('#atlas button').forEach((b, i) => {
    b.classList.toggle('current', i === hunt.scene.index);
    b.classList.toggle('locked', i >= progress.unlocked && hunt.mode.id === 'tour');
    b.querySelector('.st').textContent =
      '★'.repeat(progress.stars[i]) + '☆'.repeat(3 - progress.stars[i]);
  });
  $('status').textContent =
    `${s.spec.name}: ${hunt.found.size} found, ${hunt.remain} remain.`;
}

function showBanner(html) {
  const banner = $('banner');
  banner.innerHTML = html;
  banner.hidden = false;
}
function hideBanner() { $('banner').hidden = true; }

// --- Flow -----------------------------------------------------------------
function startHunt(sceneIndex, modeId) {
  hunt = new Hunt(sceneIndex, modeId);
  settled = false;
  buildPanelCache();
  hideBanner();
  refreshHud();
}

function finishIfNeeded() {
  if (!hunt.finished || settled) return;
  settled = true;
  const stars = hunt.settle(progress);
  saveProgress();
  if (hunt.failed) {
    sfx.fail();
    showBanner(`Out of luck in ${hunt.scene.spec.name}` +
      `<small>${hunt.found.size} of ${DIFFS_PER_SCENE} found · press R to retry, N for the next scene</small>`);
  } else {
    sfx.clear();
    showBanner(`✦ ${hunt.scene.spec.name} cleared — ${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}` +
      `<small>Score ${hunt.score} · time ${formatClock(hunt.elapsed)} vs par ${formatClock(hunt.par)} · press N for the next scene</small>`);
  }
  refreshHud();
}

function panelClick(canvas) {
  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    const result = hunt.click(x, y, performance.now());
    if (result === 'found') sfx.found();
    if (result === 'miss') sfx.miss();
    finishIfNeeded();
    refreshHud();
  });
}
panelClick(canvasA);
panelClick(canvasB);

function nextScene() {
  const next = (hunt.scene.index + 1) % ATLAS.length;
  startHunt(next, hunt.mode.id);
}

$('btn-hint').addEventListener('click', () => {
  if (hunt.useHint(performance.now()) >= 0) sfx.hint();
  refreshHud();
});
$('btn-restart').addEventListener('click', () => startHunt(hunt.scene.index, hunt.mode.id));
$('btn-next').addEventListener('click', nextScene);
const peepBtn = $('btn-peep');
peepBtn.addEventListener('pointerdown', () => { if (hunt.startPeep()) sfx.peep(); refreshHud(); });
for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) {
  peepBtn.addEventListener(ev, () => { hunt.stopPeep(); refreshHud(); });
}

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'p' && !e.repeat) { if (hunt.startPeep()) sfx.peep(); refreshHud(); }
  else if (k === 'h') { if (hunt.useHint(performance.now()) >= 0) sfx.hint(); refreshHud(); }
  else if (k === 'r') startHunt(hunt.scene.index, hunt.mode.id);
  else if (k === 'n' || k === 'enter') nextScene();
  else if (k === 'm') { soundOn = !soundOn; }
  else if (k >= '1' && k <= String(MODES.length)) startHunt(hunt.scene.index, MODES[Number(k) - 1].id);
  else if (k === 'arrowright') nextScene();
  else if (k === 'arrowleft') {
    startHunt((hunt.scene.index + ATLAS.length - 1) % ATLAS.length, hunt.mode.id);
  }
});
window.addEventListener('keyup', (e) => {
  if (e.key.toLowerCase() === 'p') { hunt.stopPeep(); refreshHud(); }
});

// Mode buttons + atlas map.
for (const mode of MODES) {
  const b = document.createElement('button');
  b.type = 'button';
  b.dataset.mode = mode.id;
  b.textContent = mode.name;
  b.title = mode.blurb;
  b.addEventListener('click', () => startHunt(hunt.scene.index, mode.id));
  $('modes').appendChild(b);
}
ATLAS.forEach((scene, i) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.innerHTML = `${i + 1}<span class="st">☆☆☆</span>`;
  b.title = `${scene.spec.name} · ${scene.tier.name} · par ${formatClock(scene.par)}`;
  b.addEventListener('click', () => {
    if (hunt.mode.id === 'tour' && i >= progress.unlocked) return;
    startHunt(i, hunt.mode.id);
  });
  $('atlas').appendChild(b);
});

// --- Main loop ------------------------------------------------------------
let lastT = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - lastT) / 1000);
  lastT = now;
  if (!showcase) {
    if (hunt.tick(dt)) finishIfNeeded();
    drawPanel(canvasA, false, now);
    drawPanel(canvasB, true, now);
    refreshHud();
  }
  requestAnimationFrame(frame);
}

// --- Showcase states for screenshots (?shot=1..4) --------------------------
// Real game states, posed: preset scene, finds, clock and progress, then a
// single static render so headless captures are stable.
const params = new URLSearchParams(location.search);
const showcase = params.has('shot');

function poseShot(n) {
  // Poses at the 8-difference ledger: cover 4 found/4 remain; Prism Peep
  // 3/5 on an odd scene so its diff cycle includes outline-swap and
  // shadow-flip; hint 6/2; Master scene 34/36 in Forged Twin, 5/3, with
  // the atlas at 79/108 stars.
  const poses = {
    1: { scene: 0, mode: 'tour', found: [0, 2, 4, 6], elapsed: 52, score: 860, combo: 4, stars: 12, unlocked: 6 },
    2: { scene: 21, mode: 'prism', found: [1, 3, 5], elapsed: 68, score: 640, combo: 3, peep: true, peepsLeft: 2, stars: 54, unlocked: 24 },
    3: { scene: 2, mode: 'sprint', found: [0, 1, 3, 4, 6, 7], elapsed: 41, timeLeft: 49, score: 1420, combo: 6, hint: true, stars: 27, unlocked: 12 },
    4: { scene: 33, mode: 'forged', found: [0, 2, 3, 5, 7], elapsed: 96, score: 1180, combo: 5, stars: 79, unlocked: 34 },
  };
  const pose = poses[n] || poses[1];
  progress = freshProgress();
  progress.unlocked = pose.unlocked;
  let left = pose.stars;
  for (let i = 0; i < ATLAS.length && left > 0; i++) {
    progress.stars[i] = Math.min(3, left);
    left -= progress.stars[i];
  }
  hunt = new Hunt(pose.scene, pose.mode);
  hunt.found = new Set(pose.found);
  hunt.elapsed = pose.elapsed;
  hunt.score = pose.score;
  hunt.combo = pose.combo;
  hunt.bestCombo = pose.combo;
  if (pose.timeLeft !== undefined) hunt.timeLeft = pose.timeLeft;
  if (pose.peepsLeft !== undefined) hunt.peepsLeft = pose.peepsLeft;
  buildPanelCache();
  if (pose.peep) hunt.peeping = true;
  if (pose.hint) {
    const open = hunt.scene.diffs.map((d, i) => i).filter((i) => !hunt.found.has(i));
    hunt.hintDiff = open[0];
    hunt.hintUntil = performance.now() + 60000;
    hunt.hintsLeft = 2;
  }
  const now = performance.now();
  drawPanel(canvasA, false, now);
  drawPanel(canvasB, true, now);
  refreshHud();
  document.title = `Moonlit Menagerie — Prism Peep: ${ledger().scenes} scenes, ${ledger().differences} differences`;
}

if (showcase) {
  poseShot(Number(params.get('shot')) || 1);
} else {
  startHunt(0, 'tour');
}
requestAnimationFrame(frame);
