// engine.js — game state and rules for Moonlit Menagerie: modes, timer,
// hearts, combo scoring, hints, Prism Peep charges, stars and progression.
// No DOM here; ui.js renders whatever this state says.

import { buildAtlas, MODES, DIFFS_PER_SCENE } from './scenes.js';

export const ATLAS = buildAtlas();

export function freshProgress() {
  return {
    stars: ATLAS.map(() => 0),       // best stars per scene, 0..3
    unlocked: 1,                      // scenes open in Atlas Tour
    totalScore: 0,
    scenesCleared: 0,
  };
}

export function totalStars(progress) {
  return progress.stars.reduce((a, b) => a + b, 0);
}

// One hunt: a single scene under one mode's rules.
export class Hunt {
  constructor(sceneIndex, modeId) {
    this.scene = ATLAS[sceneIndex];
    this.mode = MODES.find((m) => m.id === modeId) || MODES[0];
    this.found = new Set();           // diff indexes found
    this.misses = 0;
    this.hearts = this.mode.id === 'zen' ? Infinity : 3;
    this.score = 0;
    this.combo = 0;
    this.bestCombo = 0;
    this.hintsLeft = this.mode.id === 'zen' ? 99 : 3;
    this.hintDiff = -1;               // diff index currently hinted
    this.hintUntil = 0;
    // Forged Twin: the twin postcard is a forgery, so the prism refuses it
    // (no Prism Peep at all) and a wrong click costs double heart below.
    this.peepsLeft = this.mode.id === 'prism' ? 3
      : this.mode.id === 'forged' ? 0 : Infinity;
    this.peeping = false;
    this.elapsed = 0;                 // seconds hunted
    this.timeLeft = this.mode.id === 'sprint' ? 90
      : this.mode.id === 'marathon' ? this.scene.par * 1.6
        : Infinity;
    this.finished = false;
    this.failed = false;
    this.lastEvent = null;            // {type, x, y, at} for ui flourishes
  }

  get remain() { return DIFFS_PER_SCENE - this.found.size; }
  get par() { return this.scene.par; }

  // Stars: finish at all = 1, beat 1.6x par with a heart spare = 2,
  // beat par cleanly = 3. Zen always earns its finish star only.
  starsEarned() {
    if (!this.finished || this.failed) return 0;
    if (this.mode.id === 'zen') return 1;
    let stars = 1;
    if (this.elapsed <= this.par * 1.6 && this.misses <= 3) stars = 2;
    if (this.elapsed <= this.par && this.misses <= 1) stars = 3;
    return stars;
  }

  // A click at panel-normalised (x, y). Returns 'found' | 'miss' | 'done'.
  click(x, y, now) {
    if (this.finished) return 'done';
    let best = -1;
    let bestDist = Infinity;
    this.scene.diffs.forEach((d, i) => {
      if (this.found.has(i)) return;
      const dist = Math.hypot(d.x - x, (d.y - y) * 0.92);
      if (dist < d.r && dist < bestDist) { best = i; bestDist = dist; }
    });
    if (best >= 0) {
      this.found.add(best);
      this.combo += 1;
      this.bestCombo = Math.max(this.bestCombo, this.combo);
      const speedBonus = Math.max(0, Math.round(60 - this.elapsed / 4));
      this.score += 100 + this.combo * 25 + speedBonus;
      if (this.hintDiff === best) this.hintDiff = -1;
      this.lastEvent = { type: 'found', diff: best, x, y, at: now };
      if (this.found.size >= DIFFS_PER_SCENE) {
        this.finished = true;
        this.score += Math.round(this.hearts === Infinity ? 0 : this.hearts * 150);
        this.lastEvent = { type: 'cleared', x, y, at: now };
      }
      return 'found';
    }
    this.misses += 1;
    this.combo = 0;
    // Forged Twin doubles the heart cost of a wrong click (and its score
    // penalty): two careless clicks end the hunt.
    const heartCost = this.mode.id === 'forged' ? 2 : 1;
    if (this.hearts !== Infinity) this.hearts -= heartCost;
    this.score = Math.max(0, this.score - 40 * heartCost);
    this.lastEvent = { type: 'miss', x, y, at: now };
    if (this.hearts <= 0) {
      this.finished = true;
      this.failed = true;
      this.lastEvent = { type: 'failed', x, y, at: now };
    }
    return 'miss';
  }

  // Hint: quadrant flash on a random unfound difference, 2.5 seconds.
  useHint(now) {
    if (this.finished || this.hintsLeft <= 0) return -1;
    const open = this.scene.diffs
      .map((d, i) => i)
      .filter((i) => !this.found.has(i));
    if (open.length === 0) return -1;
    this.hintsLeft -= 1;
    this.score = Math.max(0, this.score - 60);
    this.hintDiff = open[Math.floor(Math.random() * open.length)];
    this.hintUntil = now + 2500;
    return this.hintDiff;
  }

  // Prism Peep: hold to make only the true differences catch rainbow halos.
  // In Prism Trial each press spends one of 3 charges.
  startPeep() {
    if (this.finished || this.peeping) return false;
    if (this.peepsLeft <= 0) return false;
    if (this.peepsLeft !== Infinity) this.peepsLeft -= 1;
    this.peeping = true;
    return true;
  }

  stopPeep() { this.peeping = false; }

  // Advance clocks by dt seconds. Returns true when time runs out.
  tick(dt) {
    if (this.finished) return false;
    this.elapsed += dt;
    if (this.timeLeft !== Infinity) {
      this.timeLeft -= dt;
      if (this.timeLeft <= 0) {
        this.timeLeft = 0;
        this.finished = true;
        this.failed = this.found.size < DIFFS_PER_SCENE;
        return true;
      }
    }
    return false;
  }

  // Fold a finished hunt into long-term progression.
  settle(progress) {
    const stars = this.starsEarned();
    const i = this.scene.index;
    if (stars > progress.stars[i]) progress.stars[i] = stars;
    if (stars > 0) {
      progress.scenesCleared += 1;
      progress.unlocked = Math.min(ATLAS.length, Math.max(progress.unlocked, i + 2));
    }
    progress.totalScore += this.score;
    return stars;
  }
}

export function formatClock(seconds) {
  if (!Number.isFinite(seconds)) return '--:--';
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
