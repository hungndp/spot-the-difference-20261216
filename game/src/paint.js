// paint.js — every painted thing in Moonlit Menagerie: backdrop horizons,
// 33 motif painters, the 16 mutation transforms, and the twin-panel painter.
// All art is procedural canvas work drawn from the scene data; no images.

import { rng } from './scenes.js';

function circle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}

function poly(ctx, pts, fill) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function rect(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
}

function line(ctx, x1, y1, x2, y2, stroke, width) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.stroke();
}

// Rotate a hex colour's hue by `deg` degrees (the hue-drift mutation).
export function hueShift(hex, deg) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) / 255; let g = ((n >> 8) & 255) / 255; let b = (n & 255) / 255;
  const max = Math.max(r, g, b); const min = Math.min(r, g, b);
  let h = 0; const l = (max + min) / 2;
  const d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  h = (((h + deg) % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  const seg = [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][Math.floor(h / 60) % 6];
  [r, g, b] = seg.map((v) => Math.round((v + m) * 255));
  return `rgb(${r},${g},${b})`;
}

// Apply one mutation kind to a slot copy for the twin panel. Returns null
// when the motif vanishes. The original panel always paints slots untouched.
export function mutateSlot(slot, kind, panelW) {
  const s = { ...slot };
  switch (kind) {
    case 'recolour': s.color = s.alt === s.color ? '#f8fafc' : s.alt; break;
    case 'vanish': return null;
    case 'grow': s.size *= 1.5; break;
    case 'shrink': s.size *= 0.52; break;
    case 'mirror-flip': s.flip = !s.flip; break;
    case 'stripe-toggle': s.stripes = !s.stripes; break;
    case 'slide-sideways': s.x += 52 / panelW; break;
    case 'lamp-out': s.dim = true; break;
    case 'swap-topper': s.topper = (s.topper + 1) % 3; break;
    case 'double': s.double = true; break;
    case 'tilt': s.tilt += 0.65; break;
    case 'pattern-swap': s.pattern = (s.pattern + 1) % 3; break;
    case 'halo-ring': s.halo = true; break;
    case 'hue-drift': s.color = hueShift(s.color, 110); break;
    case 'outline-swap': s.outline = true; break;
    case 'shadow-flip': s.shadowSide = -1; break;
    default: break;
  }
  return s;
}

// --- Motif painters -------------------------------------------------------
// Each draws centred on (0,0) inside radius u, using c (main), a (accent).
// Every painter carries one asymmetric accent so mirror-flip always shows.
const PAINTERS = {
  lantern(ctx, u, c, a) {
    line(ctx, 0, -u, 0, -u * 0.72, a, u * 0.12);
    ctx.beginPath(); ctx.ellipse(0, 0, u * 0.62, u * 0.78, 0, 0, Math.PI * 2);
    ctx.fillStyle = c; ctx.fill();
    for (const k of [-0.4, 0, 0.4]) line(ctx, k * u, -u * 0.7, k * u * 1.15, u * 0.7, a, u * 0.09);
    rect(ctx, -u * 0.3, u * 0.74, u * 0.6, u * 0.16, a);
    circle(ctx, u * 0.34, -u * 0.3, u * 0.13, '#fff7d6');
  },
  boat(ctx, u, c, a) {
    poly(ctx, [[-u * 0.9, u * 0.35], [u * 0.9, u * 0.35], [u * 0.55, u * 0.8], [-u * 0.55, u * 0.8]], c);
    line(ctx, 0, u * 0.35, 0, -u * 0.9, a, u * 0.12);
    poly(ctx, [[u * 0.08, -u * 0.88], [u * 0.08, u * 0.2], [u * 0.72, u * 0.2]], a);
    poly(ctx, [[-u * 0.08, -u * 0.7], [-u * 0.08, u * 0.2], [-u * 0.5, u * 0.2]], '#f8fafc');
    circle(ctx, u * 0.45, u * 0.52, u * 0.11, '#fff7d6');
  },
  flag(ctx, u, c, a) {
    line(ctx, -u * 0.55, -u * 0.95, -u * 0.55, u * 0.95, a, u * 0.13);
    poly(ctx, [[-u * 0.55, -u * 0.95], [u * 0.85, -u * 0.62], [-u * 0.55, -u * 0.28]], c);
    circle(ctx, u * 0.05, -u * 0.62, u * 0.14, '#f8fafc');
    circle(ctx, -u * 0.55, -u * 0.98, u * 0.13, a);
  },
  fish(ctx, u, c, a) {
    ctx.beginPath(); ctx.ellipse(-u * 0.1, 0, u * 0.72, u * 0.42, 0, 0, Math.PI * 2);
    ctx.fillStyle = c; ctx.fill();
    poly(ctx, [[u * 0.5, 0], [u * 0.95, -u * 0.45], [u * 0.95, u * 0.45]], a);
    circle(ctx, -u * 0.5, -u * 0.1, u * 0.11, '#0f172a');
    line(ctx, -u * 0.15, -u * 0.38, -u * 0.15, u * 0.38, a, u * 0.1);
    poly(ctx, [[-u * 0.05, u * 0.1], [u * 0.3, u * 0.42], [u * 0.32, u * 0.05]], a);
  },
  star(ctx, u, c, a) {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? u * 0.95 : u * 0.42;
      const t = -Math.PI / 2 + (i * Math.PI) / 5;
      pts.push([Math.cos(t) * r, Math.sin(t) * r]);
    }
    poly(ctx, pts, c);
    circle(ctx, u * 0.22, -u * 0.18, u * 0.13, a);
  },
  bottle(ctx, u, c, a) {
    rect(ctx, -u * 0.16, -u * 0.95, u * 0.32, u * 0.5, c);
    ctx.beginPath();
    ctx.moveTo(-u * 0.16, -u * 0.45); ctx.lineTo(-u * 0.45, -u * 0.05);
    ctx.lineTo(-u * 0.45, u * 0.85); ctx.lineTo(u * 0.45, u * 0.85);
    ctx.lineTo(u * 0.45, -u * 0.05); ctx.lineTo(u * 0.16, -u * 0.45);
    ctx.closePath(); ctx.fillStyle = c; ctx.fill();
    rect(ctx, -u * 0.32, u * 0.15, u * 0.64, u * 0.45, a);
    circle(ctx, u * 0.2, -u * 0.72, u * 0.09, '#f8fafc');
  },
  bell(ctx, u, c, a) {
    ctx.beginPath();
    ctx.moveTo(-u * 0.65, u * 0.55);
    ctx.quadraticCurveTo(-u * 0.6, -u * 0.55, 0, -u * 0.7);
    ctx.quadraticCurveTo(u * 0.6, -u * 0.55, u * 0.65, u * 0.55);
    ctx.closePath(); ctx.fillStyle = c; ctx.fill();
    rect(ctx, -u * 0.72, u * 0.5, u * 1.44, u * 0.18, a);
    circle(ctx, 0, u * 0.82, u * 0.16, a);
    circle(ctx, u * 0.3, -u * 0.25, u * 0.12, '#fff7d6');
  },
  shell(ctx, u, c, a) {
    ctx.beginPath(); ctx.arc(0, u * 0.35, u * 0.85, Math.PI, 0); ctx.closePath();
    ctx.fillStyle = c; ctx.fill();
    for (const t of [-0.9, -0.45, 0, 0.45, 0.9]) {
      line(ctx, 0, u * 0.35, Math.sin(t) * u * 0.85, u * 0.35 - Math.cos(t) * u * 0.85, a, u * 0.09);
    }
    rect(ctx, -u * 0.3, u * 0.32, u * 0.6, u * 0.2, a);
    circle(ctx, u * 0.45, -u * 0.15, u * 0.11, '#f8fafc');
  },
  mushroom(ctx, u, c, a) {
    ctx.beginPath(); ctx.arc(0, u * 0.05, u * 0.88, Math.PI, 0); ctx.closePath();
    ctx.fillStyle = c; ctx.fill();
    poly(ctx, [[-u * 0.28, u * 0.05], [u * 0.28, u * 0.05], [u * 0.38, u * 0.85], [-u * 0.38, u * 0.85]], '#f5e6c8');
    circle(ctx, -u * 0.4, -u * 0.35, u * 0.16, '#f8fafc');
    circle(ctx, u * 0.35, -u * 0.5, u * 0.13, a);
    circle(ctx, u * 0.05, -u * 0.15, u * 0.11, '#f8fafc');
  },
  pine(ctx, u, c, a) {
    rect(ctx, -u * 0.12, u * 0.45, u * 0.24, u * 0.5, '#7c4a2d');
    poly(ctx, [[0, -u * 0.98], [u * 0.55, -u * 0.25], [-u * 0.55, -u * 0.25]], c);
    poly(ctx, [[0, -u * 0.55], [u * 0.75, u * 0.2], [-u * 0.75, u * 0.2]], c);
    poly(ctx, [[0, -u * 0.12], [u * 0.9, u * 0.62], [-u * 0.9, u * 0.62]], c);
    circle(ctx, u * 0.42, u * 0.3, u * 0.12, a);
    circle(ctx, -u * 0.3, -u * 0.05, u * 0.1, '#f8fafc');
  },
  owl(ctx, u, c, a) {
    ctx.beginPath(); ctx.ellipse(0, u * 0.1, u * 0.62, u * 0.8, 0, 0, Math.PI * 2);
    ctx.fillStyle = c; ctx.fill();
    poly(ctx, [[-u * 0.55, -u * 0.55], [-u * 0.2, -u * 0.95], [-u * 0.05, -u * 0.55]], c);
    poly(ctx, [[u * 0.55, -u * 0.55], [u * 0.2, -u * 0.95], [u * 0.05, -u * 0.55]], c);
    circle(ctx, -u * 0.26, -u * 0.25, u * 0.24, '#f8fafc');
    circle(ctx, u * 0.26, -u * 0.25, u * 0.24, '#f8fafc');
    circle(ctx, -u * 0.26, -u * 0.25, u * 0.11, '#0f172a');
    circle(ctx, u * 0.34, -u * 0.25, u * 0.11, '#0f172a');
    poly(ctx, [[-u * 0.13, u * 0.02], [u * 0.13, u * 0.02], [0, u * 0.24]], a);
    ctx.beginPath(); ctx.ellipse(u * 0.08, u * 0.55, u * 0.34, u * 0.3, 0, 0, Math.PI * 2);
    ctx.fillStyle = a; ctx.globalAlpha = 0.55; ctx.fill(); ctx.globalAlpha = 1;
  },
  flower(ctx, u, c, a) {
    line(ctx, 0, u * 0.95, 0, u * 0.1, '#2e9e5b', u * 0.13);
    poly(ctx, [[0, u * 0.55], [u * 0.55, u * 0.35], [u * 0.1, u * 0.8]], '#2e9e5b');
    for (let i = 0; i < 6; i++) {
      const t = (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.ellipse(Math.cos(t) * u * 0.42, -u * 0.35 + Math.sin(t) * u * 0.42, u * 0.3, u * 0.2, t, 0, Math.PI * 2);
      ctx.fillStyle = c; ctx.fill();
    }
    circle(ctx, 0, -u * 0.35, u * 0.24, a);
    circle(ctx, u * 0.09, -u * 0.42, u * 0.08, '#fff7d6');
  },
  gem(ctx, u, c, a) {
    poly(ctx, [[-u * 0.7, -u * 0.35], [-u * 0.3, -u * 0.8], [u * 0.3, -u * 0.8], [u * 0.7, -u * 0.35], [0, u * 0.9]], c);
    poly(ctx, [[-u * 0.7, -u * 0.35], [u * 0.7, -u * 0.35], [0, u * 0.9]], a);
    ctx.globalAlpha = 0.35;
    poly(ctx, [[-u * 0.3, -u * 0.8], [u * 0.05, -u * 0.35], [-u * 0.35, -u * 0.35]], '#ffffff');
    ctx.globalAlpha = 1;
    circle(ctx, u * 0.38, -u * 0.58, u * 0.1, '#ffffff');
  },
  candle(ctx, u, c, a) {
    rect(ctx, -u * 0.32, -u * 0.15, u * 0.64, u * 1.0, c);
    rect(ctx, -u * 0.5, u * 0.82, u * 1.0, u * 0.14, a);
    ctx.beginPath();
    ctx.ellipse(u * 0.06, -u * 0.55, u * 0.2, u * 0.38, 0.25, 0, Math.PI * 2);
    ctx.fillStyle = '#ffb454'; ctx.fill();
    ctx.beginPath();
    ctx.ellipse(u * 0.06, -u * 0.45, u * 0.1, u * 0.2, 0.25, 0, Math.PI * 2);
    ctx.fillStyle = '#fff3c4'; ctx.fill();
    circle(ctx, u * 0.16, u * 0.3, u * 0.1, a);
  },
  butterfly(ctx, u, c, a) {
    for (const sgn of [-1, 1]) {
      ctx.beginPath(); ctx.ellipse(sgn * u * 0.45, -u * 0.3, u * 0.45, u * 0.32, sgn * 0.6, 0, Math.PI * 2);
      ctx.fillStyle = c; ctx.fill();
      ctx.beginPath(); ctx.ellipse(sgn * u * 0.4, u * 0.35, u * 0.36, u * 0.27, -sgn * 0.5, 0, Math.PI * 2);
      ctx.fillStyle = a; ctx.fill();
    }
    ctx.beginPath(); ctx.ellipse(0, 0, u * 0.13, u * 0.62, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#1f2937'; ctx.fill();
    line(ctx, 0, -u * 0.55, -u * 0.4, -u * 0.92, '#1f2937', u * 0.08);
    line(ctx, 0, -u * 0.55, u * 0.55, -u * 0.85, '#1f2937', u * 0.08);
    circle(ctx, u * 0.5, -u * 0.35, u * 0.12, '#f8fafc');
  },
  key(ctx, u, c, a) {
    ctx.beginPath(); ctx.arc(-u * 0.45, -u * 0.35, u * 0.42, 0, Math.PI * 2);
    ctx.strokeStyle = c; ctx.lineWidth = u * 0.2; ctx.stroke();
    line(ctx, -u * 0.18, -u * 0.1, u * 0.75, u * 0.72, c, u * 0.2);
    line(ctx, u * 0.45, u * 0.45, u * 0.78, u * 0.28, a, u * 0.16);
    line(ctx, u * 0.68, u * 0.65, u * 0.95, u * 0.45, a, u * 0.16);
    circle(ctx, -u * 0.45, -u * 0.35, u * 0.13, a);
  },
  balloon(ctx, u, c, a) {
    ctx.beginPath(); ctx.ellipse(0, -u * 0.25, u * 0.66, u * 0.75, 0, 0, Math.PI * 2);
    ctx.fillStyle = c; ctx.fill();
    ctx.beginPath(); ctx.ellipse(u * 0.3, -u * 0.25, u * 0.3, u * 0.72, 0, 0, Math.PI * 2);
    ctx.fillStyle = a; ctx.globalAlpha = 0.6; ctx.fill(); ctx.globalAlpha = 1;
    poly(ctx, [[-u * 0.14, u * 0.48], [u * 0.14, u * 0.48], [0, u * 0.68]], a);
    ctx.beginPath(); ctx.moveTo(0, u * 0.68);
    ctx.quadraticCurveTo(u * 0.3, u * 0.82, u * 0.05, u * 0.98);
    ctx.strokeStyle = '#e5e7eb'; ctx.lineWidth = u * 0.07; ctx.stroke();
    circle(ctx, -u * 0.28, -u * 0.55, u * 0.13, '#ffffff');
  },
  kite(ctx, u, c, a) {
    poly(ctx, [[0, -u * 0.95], [u * 0.62, -u * 0.1], [0, u * 0.55], [-u * 0.62, -u * 0.1]], c);
    poly(ctx, [[0, -u * 0.95], [u * 0.62, -u * 0.1], [0, -u * 0.1]], a);
    line(ctx, 0, -u * 0.95, 0, u * 0.55, '#f8fafc', u * 0.06);
    ctx.beginPath(); ctx.moveTo(0, u * 0.55);
    ctx.quadraticCurveTo(-u * 0.45, u * 0.8, u * 0.1, u * 0.98);
    ctx.strokeStyle = '#e5e7eb'; ctx.lineWidth = u * 0.07; ctx.stroke();
    poly(ctx, [[-u * 0.28, u * 0.72], [-u * 0.02, u * 0.8], [-u * 0.24, u * 0.9]], a);
  },
  drum(ctx, u, c, a) {
    rect(ctx, -u * 0.72, -u * 0.45, u * 1.44, u * 1.0, c);
    ctx.beginPath(); ctx.ellipse(0, -u * 0.45, u * 0.72, u * 0.22, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#f8fafc'; ctx.fill();
    for (let i = -2; i <= 2; i++) {
      line(ctx, i * u * 0.3, -u * 0.25, i * u * 0.3 + u * 0.15, u * 0.5, a, u * 0.09);
    }
    line(ctx, -u * 0.75, -u * 0.95, -u * 0.2, -u * 0.5, a, u * 0.1);
    circle(ctx, -u * 0.78, -u * 0.97, u * 0.12, a);
    line(ctx, u * 0.85, -u * 0.8, u * 0.3, -u * 0.48, a, u * 0.1);
    circle(ctx, u * 0.88, -u * 0.82, u * 0.12, a);
  },
  hat(ctx, u, c, a) {
    rect(ctx, -u * 0.45, -u * 0.75, u * 0.9, u * 0.95, c);
    rect(ctx, -u * 0.45, u * 0.02, u * 0.9, u * 0.2, a);
    ctx.beginPath(); ctx.ellipse(0, u * 0.28, u * 0.92, u * 0.2, 0, 0, Math.PI * 2);
    ctx.fillStyle = c; ctx.fill();
    circle(ctx, u * 0.45, -u * 0.55, u * 0.15, a);
    circle(ctx, u * 0.28, -u * 0.38, u * 0.1, '#f8fafc');
  },
  wheel(ctx, u, c, a) {
    ctx.beginPath(); ctx.arc(0, 0, u * 0.82, 0, Math.PI * 2);
    ctx.strokeStyle = c; ctx.lineWidth = u * 0.16; ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const t = (i * Math.PI) / 3 + 0.3;
      line(ctx, 0, 0, Math.cos(t) * u * 0.8, Math.sin(t) * u * 0.8, a, u * 0.1);
      circle(ctx, Math.cos(t) * u * 0.82, Math.sin(t) * u * 0.82, u * 0.13, i === 0 ? '#f8fafc' : a);
    }
    circle(ctx, 0, 0, u * 0.18, c);
  },
  tower(ctx, u, c, a) {
    poly(ctx, [[-u * 0.42, u * 0.9], [-u * 0.3, -u * 0.35], [u * 0.3, -u * 0.35], [u * 0.42, u * 0.9]], c);
    poly(ctx, [[-u * 0.5, -u * 0.35], [0, -u * 0.95], [u * 0.5, -u * 0.35]], a);
    rect(ctx, -u * 0.14, -u * 0.15, u * 0.28, u * 0.34, '#fff3c4');
    rect(ctx, u * 0.08, u * 0.35, u * 0.24, u * 0.3, '#fff3c4');
    line(ctx, 0, -u * 0.95, 0, -u * 1.05, a, u * 0.08);
  },
  rocket(ctx, u, c, a) {
    ctx.beginPath();
    ctx.moveTo(0, -u * 0.98);
    ctx.quadraticCurveTo(u * 0.5, -u * 0.4, u * 0.42, u * 0.35);
    ctx.lineTo(-u * 0.42, u * 0.35);
    ctx.quadraticCurveTo(-u * 0.5, -u * 0.4, 0, -u * 0.98);
    ctx.fillStyle = c; ctx.fill();
    poly(ctx, [[-u * 0.42, u * 0.05], [-u * 0.85, u * 0.65], [-u * 0.4, u * 0.5]], a);
    poly(ctx, [[u * 0.42, u * 0.05], [u * 0.85, u * 0.65], [u * 0.4, u * 0.5]], a);
    circle(ctx, u * 0.05, -u * 0.35, u * 0.2, '#bae6fd');
    poly(ctx, [[-u * 0.2, u * 0.4], [u * 0.2, u * 0.4], [0, u * 0.95]], '#ffb454');
  },
  moon(ctx, u, c, a) {
    // Crescent via even-odd fill: outer disc minus an offset disc, so the
    // backdrop shows through instead of a punched hole.
    ctx.beginPath();
    ctx.arc(0, 0, u * 0.85, 0, Math.PI * 2);
    ctx.arc(u * 0.42, -u * 0.28, u * 0.72, 0, Math.PI * 2);
    ctx.fillStyle = c;
    ctx.fill('evenodd');
    circle(ctx, -u * 0.45, u * 0.35, u * 0.12, a);
    circle(ctx, -u * 0.2, -u * 0.5, u * 0.09, a);
  },
  teapot(ctx, u, c, a) {
    ctx.beginPath(); ctx.ellipse(0, u * 0.25, u * 0.68, u * 0.55, 0, 0, Math.PI * 2);
    ctx.fillStyle = c; ctx.fill();
    poly(ctx, [[-u * 0.55, u * 0.05], [-u * 0.98, -u * 0.35], [-u * 0.82, u * 0.3]], c);
    ctx.beginPath(); ctx.arc(u * 0.72, u * 0.2, u * 0.3, -1.2, 1.2);
    ctx.strokeStyle = a; ctx.lineWidth = u * 0.13; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -u * 0.28, u * 0.34, u * 0.16, 0, 0, Math.PI * 2);
    ctx.fillStyle = a; ctx.fill();
    circle(ctx, u * 0.05, -u * 0.48, u * 0.12, a);
    circle(ctx, u * 0.3, u * 0.3, u * 0.11, '#f8fafc');
  },
  umbrella(ctx, u, c, a) {
    ctx.beginPath(); ctx.arc(0, u * 0.05, u * 0.92, Math.PI, 0); ctx.closePath();
    ctx.fillStyle = c; ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, -u * 0.87);
    ctx.quadraticCurveTo(u * 0.45, -u * 0.3, u * 0.55, u * 0.05);
    ctx.lineTo(u * 0.15, u * 0.05);
    ctx.quadraticCurveTo(u * 0.1, -u * 0.4, 0, -u * 0.87);
    ctx.fillStyle = a; ctx.globalAlpha = 0.75; ctx.fill(); ctx.globalAlpha = 1;
    line(ctx, 0, u * 0.05, 0, u * 0.75, a, u * 0.11);
    ctx.beginPath(); ctx.arc(u * 0.16, u * 0.75, u * 0.16, 0, Math.PI);
    ctx.strokeStyle = a; ctx.lineWidth = u * 0.11; ctx.stroke();
    circle(ctx, -u * 0.5, -u * 0.4, u * 0.11, '#f8fafc');
  },
  house(ctx, u, c, a) {
    rect(ctx, -u * 0.62, -u * 0.05, u * 1.24, u * 0.9, c);
    poly(ctx, [[-u * 0.78, -u * 0.05], [0, -u * 0.85], [u * 0.78, -u * 0.05]], a);
    rect(ctx, -u * 0.16, u * 0.3, u * 0.32, u * 0.55, '#3f2d20');
    rect(ctx, u * 0.28, u * 0.12, u * 0.28, u * 0.28, '#fff3c4');
    rect(ctx, u * 0.38, -u * 0.78, u * 0.2, u * 0.42, a);
  },
  bird(ctx, u, c, a) {
    ctx.beginPath(); ctx.ellipse(-u * 0.05, u * 0.1, u * 0.62, u * 0.45, -0.25, 0, Math.PI * 2);
    ctx.fillStyle = c; ctx.fill();
    circle(ctx, u * 0.48, -u * 0.32, u * 0.3, c);
    poly(ctx, [[u * 0.72, -u * 0.38], [u * 1.0, -u * 0.25], [u * 0.7, -u * 0.15]], a);
    circle(ctx, u * 0.55, -u * 0.4, u * 0.08, '#0f172a');
    ctx.beginPath(); ctx.ellipse(-u * 0.1, u * 0.05, u * 0.38, u * 0.22, -0.4, 0, Math.PI * 2);
    ctx.fillStyle = a; ctx.fill();
    poly(ctx, [[-u * 0.6, u * 0.25], [-u * 0.98, u * 0.55], [-u * 0.45, u * 0.5]], a);
    line(ctx, u * 0.05, u * 0.52, u * 0.05, u * 0.85, a, u * 0.08);
    line(ctx, u * 0.28, u * 0.5, u * 0.32, u * 0.85, a, u * 0.08);
  },
  sun(ctx, u, c, a) {
    for (let i = 0; i < 8; i++) {
      const t = (i * Math.PI) / 4 + 0.2;
      line(ctx, Math.cos(t) * u * 0.55, Math.sin(t) * u * 0.55,
        Math.cos(t) * u * 0.95, Math.sin(t) * u * 0.95, a, u * 0.14);
    }
    circle(ctx, 0, 0, u * 0.55, c);
    circle(ctx, u * 0.18, -u * 0.12, u * 0.1, '#fff7d6');
    circle(ctx, -u * 0.2, u * 0.15, u * 0.08, a);
  },
  cloud(ctx, u, c, a) {
    circle(ctx, -u * 0.42, u * 0.18, u * 0.4, c);
    circle(ctx, u * 0.05, -u * 0.12, u * 0.52, c);
    circle(ctx, u * 0.5, u * 0.2, u * 0.36, c);
    rect(ctx, -u * 0.8, u * 0.15, u * 1.62, u * 0.42, c);
    circle(ctx, u * 0.32, -u * 0.3, u * 0.12, a);
    line(ctx, -u * 0.4, u * 0.72, -u * 0.5, u * 0.95, a, u * 0.09);
    line(ctx, u * 0.15, u * 0.72, u * 0.05, u * 0.95, a, u * 0.09);
  },
  windmill(ctx, u, c, a) {
    poly(ctx, [[-u * 0.34, u * 0.95], [-u * 0.2, -u * 0.1], [u * 0.2, -u * 0.1], [u * 0.34, u * 0.95]], c);
    rect(ctx, -u * 0.13, u * 0.45, u * 0.26, u * 0.5, '#3f2d20');
    for (let i = 0; i < 4; i++) {
      const t = (i * Math.PI) / 2 + 0.5;
      const x = Math.cos(t); const y = Math.sin(t);
      poly(ctx, [[0, -u * 0.25],
        [x * u * 0.85 - y * u * 0.14, -u * 0.25 + y * u * 0.85 + x * u * 0.14],
        [x * u * 0.85 + y * u * 0.14, -u * 0.25 + y * u * 0.85 - x * u * 0.14]], a);
    }
    circle(ctx, 0, -u * 0.25, u * 0.13, c);
  },
  anchor(ctx, u, c, a) {
    ctx.beginPath(); ctx.arc(0, -u * 0.68, u * 0.2, 0, Math.PI * 2);
    ctx.strokeStyle = c; ctx.lineWidth = u * 0.13; ctx.stroke();
    line(ctx, 0, -u * 0.48, 0, u * 0.72, c, u * 0.15);
    line(ctx, -u * 0.45, -u * 0.3, u * 0.45, -u * 0.3, a, u * 0.13);
    ctx.beginPath(); ctx.arc(0, u * 0.05, u * 0.72, 0.25 * Math.PI, 0.75 * Math.PI);
    ctx.strokeStyle = c; ctx.lineWidth = u * 0.15; ctx.stroke();
    poly(ctx, [[-u * 0.72, u * 0.28], [-u * 0.42, u * 0.18], [-u * 0.58, u * 0.52]], a);
    poly(ctx, [[u * 0.72, u * 0.28], [u * 0.42, u * 0.18], [u * 0.58, u * 0.52]], a);
  },
  bridge(ctx, u, c, a) {
    ctx.beginPath(); ctx.arc(0, u * 0.55, u * 0.85, Math.PI, 0);
    ctx.strokeStyle = c; ctx.lineWidth = u * 0.2; ctx.stroke();
    line(ctx, -u * 0.95, u * 0.55, u * 0.95, u * 0.55, c, u * 0.16);
    for (const k of [-0.6, -0.3, 0, 0.3, 0.6]) {
      const top = u * 0.55 - Math.sqrt(Math.max(0, 0.72 - k * k)) * u;
      line(ctx, k * u, top, k * u, u * 0.55, a, u * 0.08);
    }
    circle(ctx, u * 0.6, -u * 0.32, u * 0.12, a);
    rect(ctx, -u * 0.95, u * 0.68, u * 1.9, u * 0.14, a);
  },
};

export const MOTIF_NAMES = Object.keys(PAINTERS);

// Generic overlays: stripes, pattern, topper, halo, dim. These are what
// several mutation kinds toggle, so they must read clearly at panel size.
function overlays(ctx, s, u) {
  if (s.stripes) {
    ctx.save();
    ctx.beginPath(); ctx.arc(0, 0, u * 0.92, 0, Math.PI * 2); ctx.clip();
    ctx.globalAlpha = 0.38;
    rect(ctx, -u, -u * 0.5, u * 2, u * 0.24, '#ffffff');
    rect(ctx, -u, u * 0.12, u * 2, u * 0.24, '#ffffff');
    ctx.restore();
    ctx.globalAlpha = 1;
  }
  if (s.pattern === 1) {
    ctx.globalAlpha = 0.85;
    for (const [dx, dy] of [[-0.42, -0.38], [0.38, -0.14], [-0.08, 0.34], [0.42, 0.48]]) {
      circle(ctx, dx * u, dy * u, u * 0.1, '#ffffff');
    }
    ctx.globalAlpha = 1;
  } else if (s.pattern === 2) {
    // A small stitched diamond at the centre — reads as decoration, and a
    // pattern-swap mutation still shows against dots or plain.
    ctx.save();
    ctx.rotate(Math.PI / 4);
    ctx.globalAlpha = 0.9;
    rect(ctx, -u * 0.17, -u * 0.17, u * 0.34, u * 0.34, '#ffffff');
    ctx.restore();
    ctx.globalAlpha = 1;
    circle(ctx, 0, 0, u * 0.09, s.alt);
  }
  // Topper: 0 = star bead, 1 = heart bead, 2 = ring bead, worn above.
  const ty = -u * 1.08;
  if (s.topper === 0) {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? u * 0.24 : u * 0.11;
      const t = -Math.PI / 2 + (i * Math.PI) / 5;
      pts.push([Math.cos(t) * r, ty + Math.sin(t) * r]);
    }
    poly(ctx, pts, '#ffd166');
  } else if (s.topper === 1) {
    ctx.beginPath();
    ctx.moveTo(0, ty + u * 0.22);
    ctx.bezierCurveTo(-u * 0.34, ty - u * 0.05, -u * 0.18, ty - u * 0.3, 0, ty - u * 0.1);
    ctx.bezierCurveTo(u * 0.18, ty - u * 0.3, u * 0.34, ty - u * 0.05, 0, ty + u * 0.22);
    ctx.fillStyle = '#ef476f'; ctx.fill();
  } else {
    ctx.beginPath(); ctx.arc(0, ty, u * 0.17, 0, Math.PI * 2);
    ctx.strokeStyle = '#8be9fd'; ctx.lineWidth = u * 0.09; ctx.stroke();
  }
  if (s.halo) {
    ctx.beginPath(); ctx.arc(0, 0, u * 1.12, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffe66d'; ctx.lineWidth = u * 0.11; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, u * 1.28, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,230,109,0.45)'; ctx.lineWidth = u * 0.07; ctx.stroke();
  }
  if (s.dim) {
    ctx.beginPath(); ctx.arc(0, 0, u * 1.02, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(15,18,28,0.62)'; ctx.fill();
  }
  if (s.outline) {
    // Outline-swap: the twin gains a thick dashed white frame where the
    // original wore none — a stroke-style flip, distinct from halo-ring's
    // solid gold double circle.
    ctx.save();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = u * 0.15;
    ctx.setLineDash([u * 0.38, u * 0.24]);
    ctx.beginPath(); ctx.roundRect(-u * 1.08, -u * 1.08, u * 2.16, u * 2.16, u * 0.3);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(15,18,28,0.55)';
    ctx.lineWidth = u * 0.05;
    ctx.beginPath(); ctx.roundRect(-u * 1.2, -u * 1.2, u * 2.4, u * 2.4, u * 0.36);
    ctx.stroke();
    ctx.restore();
  }
}

function paintSlot(ctx, s, w, h) {
  const u = s.size * w;
  const draw = (dx, dy, scale) => {
    ctx.save();
    ctx.translate(s.x * w + dx, s.y * h + dy);
    ctx.rotate(s.tilt);
    // Every motif casts a soft drop shadow to one side; the shadow-flip
    // mutation swaps that side on the twin. Drawn outside the mirror-flip
    // scale so "left" and "right" mean the same on both panels.
    ctx.beginPath();
    ctx.ellipse((s.shadowSide || 1) * u * 0.62 * scale, u * 0.8 * scale,
      u * 0.78 * scale, u * 0.3 * scale, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(8,8,24,0.26)';
    ctx.fill();
    ctx.scale((s.flip ? -1 : 1) * scale, scale);
    PAINTERS[s.motif](ctx, u, s.color, s.alt);
    overlays(ctx, s, u);
    ctx.restore();
  };
  draw(0, 0, 1);
  if (s.double) draw(u * 1.15, u * 0.55, 0.62);
}

// --- Backdrops ------------------------------------------------------------
function paintBackdrop(ctx, scene, w, h) {
  const { spec } = scene;
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, spec.sky[0]);
  grad.addColorStop(0.72, spec.sky[1]);
  grad.addColorStop(0.72, spec.ground);
  grad.addColorStop(1, spec.ground);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  // Seeded sky sparkle: identical on both panels (same seed, same order).
  const rand = rng(1234567 + scene.index * 977);
  for (let i = 0; i < 70; i++) {
    const x = rand() * w; const y = rand() * h * 0.66; const r = 0.8 + rand() * 1.8;
    ctx.globalAlpha = 0.35 + rand() * 0.6;
    circle(ctx, x, y, r, '#ffffff');
  }
  ctx.globalAlpha = 1;
  const horizon = h * 0.72;
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  const kind = spec.backdrop;
  if (kind === 'harbor' || kind === 'canal' || kind === 'reef') {
    for (let i = 0; i < 9; i++) {
      ctx.beginPath();
      ctx.ellipse((i + 0.5) * (w / 9), horizon + h * 0.09 + (i % 3) * h * 0.07, w * 0.07, h * 0.016, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(0, horizon - h * 0.02, w, h * 0.025);
  } else if (kind === 'forest' || kind === 'garden') {
    for (let i = 0; i < 12; i++) {
      const x = (i + 0.5) * (w / 12);
      const th = h * (0.16 + ((i * 37) % 10) / 90);
      poly(ctx, [[x, horizon - th], [x + w * 0.035, horizon], [x - w * 0.035, horizon]], 'rgba(0,0,0,0.32)');
    }
  } else if (kind === 'fair' || kind === 'market' || kind === 'stage') {
    // Bunting strings across the top.
    for (let row = 0; row < 2; row++) {
      const y0 = h * (0.045 + row * 0.085);
      ctx.beginPath(); ctx.moveTo(0, y0);
      ctx.quadraticCurveTo(w / 2, y0 + h * 0.09, w, y0);
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2; ctx.stroke();
      for (let i = 0; i < 14; i++) {
        const t = (i + 0.5) / 14;
        const x = t * w;
        const y = y0 + Math.sin(t * Math.PI) * h * 0.045;
        poly(ctx, [[x - 9, y], [x + 9, y], [x, y + h * 0.045]],
          ['#ef476f', '#ffd166', '#06d6a0', '#4cc9f0'][i % 4]);
      }
    }
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    for (let i = 0; i < 7; i++) ctx.fillRect(i * (w / 7) + 4, horizon - h * 0.05, w / 7 - 8, h * 0.05);
  } else if (kind === 'village' || kind === 'terrace') {
    for (let i = 0; i < 6; i++) {
      const x = i * (w / 6);
      const bh = h * (0.12 + ((i * 53) % 10) / 110);
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fillRect(x + 3, horizon - bh, w / 6 - 6, bh);
      poly(ctx, [[x, horizon - bh], [x + w / 12, horizon - bh - h * 0.06], [x + w / 6, horizon - bh]], 'rgba(0,0,0,0.38)');
      ctx.fillStyle = 'rgba(255,220,130,0.85)';
      ctx.fillRect(x + w * 0.035, horizon - bh * 0.62, 7, 9);
      ctx.fillRect(x + w * 0.1, horizon - bh * 0.4, 7, 9);
    }
  } else {
    // hill / downs / dunes: rolling silhouette ridges.
    for (const [off, alpha] of [[0.1, 0.18], [0.04, 0.3]]) {
      ctx.beginPath();
      ctx.moveTo(0, horizon);
      for (let i = 0; i <= 8; i++) {
        ctx.lineTo((i / 8) * w, horizon - h * off * (0.5 + 0.5 * Math.sin(i * 1.7 + scene.index)));
      }
      ctx.lineTo(w, horizon);
      ctx.closePath();
      ctx.fillStyle = `rgba(0,0,0,${alpha})`;
      ctx.fill();
    }
  }
  // Soft vignette so panels read as painted postcards.
  const vg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.42, w / 2, h / 2, Math.max(w, h) * 0.78);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.32)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, w, h);
}

// Paint one panel. `twin` applies the scene's 8 mutations; the original
// paints every slot untouched. `prism` (0..1) draws the Prism Peep shimmer:
// chromatic ghost offsets on the whole panel plus rainbow halos that only
// the mutated slots catch — the signature mechanic made visible.
export function paintPanel(ctx, scene, w, h, twin, prism = 0) {
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip();
  paintBackdrop(ctx, scene, w, h);
  const mutated = new Map(scene.diffs.map((d) => [d.slotId, d.kind]));
  for (const slot of scene.slots) {
    let s = slot;
    if (twin && mutated.has(slot.id)) {
      s = mutateSlot(slot, mutated.get(slot.id), w);
      if (!s) continue;
    }
    paintSlot(ctx, s, w, h);
  }
  if (prism > 0) {
    // Spectrum wash sweeping the panel.
    const sweep = ctx.createLinearGradient(0, 0, w, h);
    sweep.addColorStop(0, `rgba(239,71,111,${0.16 * prism})`);
    sweep.addColorStop(0.35, `rgba(255,209,102,${0.16 * prism})`);
    sweep.addColorStop(0.65, `rgba(6,214,160,${0.16 * prism})`);
    sweep.addColorStop(1, `rgba(76,201,240,${0.18 * prism})`);
    ctx.fillStyle = sweep;
    ctx.fillRect(0, 0, w, h);
    if (twin) {
      // Only true differences catch the prism: rainbow double halos.
      for (const d of scene.diffs) {
        const slot = scene.slots[d.slotId];
        const cx = slot.x * w; const cy = slot.y * h;
        const r = slot.size * w * 1.45;
        for (const [rr, col] of [[r, '#ef476f'], [r * 0.82, '#ffd166'], [r * 0.64, '#06d6a0']]) {
          ctx.beginPath(); ctx.arc(cx, cy, rr, 0, Math.PI * 2);
          ctx.strokeStyle = col;
          ctx.globalAlpha = 0.92 * prism;
          ctx.lineWidth = 5;
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
    }
  }
  ctx.restore();
}
