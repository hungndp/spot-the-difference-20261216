// scenes.js — the atlas data for Moonlit Menagerie and the deterministic
// scene builder. Pure data and maths: no DOM, no canvas, so the same module
// runs in the browser and under Node for the volume-ledger sanity check.
//
// Ledger: 36 scenes x 8 differences = 288 differences, 16 mutation kinds
// (every kind used exactly 18 times, by construction), 6 modes, 108 stars
// (3 per scene), 64 motifs per panel (2,304 painted motifs in the atlas).

export const MUTATION_KINDS = [
  'recolour', 'vanish', 'grow', 'shrink', 'mirror-flip', 'stripe-toggle',
  'slide-sideways', 'lamp-out', 'swap-topper', 'double', 'tilt',
  'pattern-swap', 'halo-ring', 'hue-drift', 'outline-swap', 'shadow-flip',
];

export const MODES = [
  { id: 'tour', name: 'Atlas Tour', blurb: 'All 36 scenes in order, stars and par times.' },
  { id: 'sprint', name: 'Sprint 90s', blurb: 'One scene, ninety seconds, combo scoring.' },
  { id: 'zen', name: 'Zen Hunt', blurb: 'No timer, no hearts — just the hunt.' },
  { id: 'prism', name: 'Prism Trial', blurb: 'Only 3 Prism Peeps per scene. Spend them well.' },
  { id: 'marathon', name: 'Moon Marathon', blurb: 'Chain all 36 scenes against one long clock.' },
  { id: 'forged', name: 'Forged Twin', blurb: 'The twin is a forged postcard: wrong clicks cost double heart, no Prism Peep.' },
];

export const TIERS = [
  { id: 'gentle', name: 'Gentle', scenes: 12, parScale: 1.5 },
  { id: 'keen', name: 'Keen', scenes: 12, parScale: 1.15 },
  { id: 'master', name: 'Master', scenes: 12, parScale: 0.85 },
];

// Each scene: a painted postcard from the menagerie's night atlas. `sky` and
// `ground` are the two gradient stops, `accent` tints the furniture, `motifs`
// is the cast of painted things that populate the panel, `backdrop` picks the
// horizon painter, and `par` is the seconds a keen hunter needs for 3 stars.
export const SCENES = [
  { name: 'Lantern Quay', backdrop: 'harbor', sky: ['#1b2a5e', '#3d5a99'], ground: '#14213d', accent: '#ffb454', par: 95, motifs: ['lantern', 'boat', 'flag', 'fish', 'star', 'bottle', 'bell', 'shell'] },
  { name: 'Mushroom Hollow', backdrop: 'forest', sky: ['#123524', '#2e6b4f'], ground: '#0d2417', accent: '#ff7a66', par: 100, motifs: ['mushroom', 'pine', 'owl', 'flower', 'gem', 'candle', 'butterfly', 'key'] },
  { name: 'Balloon Fair', backdrop: 'fair', sky: ['#3a1c71', '#d76d77'], ground: '#2a1450', accent: '#ffd166', par: 90, motifs: ['balloon', 'kite', 'flag', 'drum', 'hat', 'star', 'wheel', 'bell'] },
  { name: 'Observatory Hill', backdrop: 'hill', sky: ['#0b1026', '#274156'], ground: '#0a1a24', accent: '#8be9fd', par: 110, motifs: ['tower', 'rocket', 'moon', 'star', 'gem', 'lantern', 'kite', 'owl'] },
  { name: 'Teapot Terrace', backdrop: 'terrace', sky: ['#4a1942', '#893168'], ground: '#33102c', accent: '#f6bd60', par: 95, motifs: ['teapot', 'candle', 'flower', 'umbrella', 'hat', 'bottle', 'butterfly', 'bell'] },
  { name: 'Windmill Downs', backdrop: 'downs', sky: ['#173f5f', '#20639b'], ground: '#123524', accent: '#f6d55c', par: 100, motifs: ['windmill', 'house', 'flower', 'bird', 'kite', 'sun', 'cloud', 'flag'] },
  { name: 'Coral Arcade', backdrop: 'reef', sky: ['#063b4d', '#0e7490'], ground: '#04222e', accent: '#fb7185', par: 105, motifs: ['fish', 'shell', 'anchor', 'gem', 'star', 'bottle', 'boat', 'bell'] },
  { name: 'Clockwork Market', backdrop: 'market', sky: ['#3b2f2f', '#7c4a2d'], ground: '#241a14', accent: '#e9c46a', par: 115, motifs: ['wheel', 'key', 'lantern', 'hat', 'drum', 'bottle', 'bell', 'flag'] },
  { name: 'Firefly Canal', backdrop: 'canal', sky: ['#14213d', '#1d3557'], ground: '#0b1526', accent: '#caffbf', par: 100, motifs: ['boat', 'lantern', 'house', 'fish', 'star', 'flower', 'bridge', 'owl'] },
  { name: 'Snowglobe Village', backdrop: 'village', sky: ['#1e3a5f', '#5b8e7d'], ground: '#dbeafe', accent: '#ef476f', par: 95, motifs: ['house', 'pine', 'lantern', 'hat', 'star', 'bell', 'candle', 'bird'] },
  { name: 'Desert Caravan', backdrop: 'dunes', sky: ['#7f4f24', '#ddb892'], ground: '#9c6644', accent: '#ffe6a7', par: 100, motifs: ['umbrella', 'bottle', 'sun', 'flag', 'gem', 'hat', 'lantern', 'bird'] },
  { name: 'Puppet Theatre', backdrop: 'stage', sky: ['#370617', '#9d0208'], ground: '#22040f', accent: '#ffba08', par: 110, motifs: ['hat', 'drum', 'star', 'moon', 'key', 'bell', 'flower', 'kite'] },
  { name: 'Kite Festival', backdrop: 'fair', sky: ['#155e75', '#38bdf8'], ground: '#164e63', accent: '#fde68a', par: 90, motifs: ['kite', 'balloon', 'bird', 'cloud', 'flag', 'sun', 'butterfly', 'wheel'] },
  { name: 'Herb Garden', backdrop: 'garden', sky: ['#1a4331', '#40916c'], ground: '#10281d', accent: '#d8f3dc', par: 105, motifs: ['flower', 'mushroom', 'butterfly', 'teapot', 'bottle', 'bird', 'gem', 'candle'] },
  { name: 'Lighthouse Rocks', backdrop: 'harbor', sky: ['#111827', '#334155'], ground: '#0b1220', accent: '#facc15', par: 100, motifs: ['tower', 'boat', 'anchor', 'shell', 'star', 'fish', 'lantern', 'flag'] },
  { name: 'Carnival Midway', backdrop: 'fair', sky: ['#581c87', '#db2777'], ground: '#3b0764', accent: '#fde047', par: 115, motifs: ['wheel', 'balloon', 'drum', 'hat', 'star', 'bell', 'flag', 'kite'] },
  { name: 'Bamboo Shrine', backdrop: 'forest', sky: ['#14532d', '#4d7c0f'], ground: '#052e16', accent: '#fda4af', par: 110, motifs: ['lantern', 'flower', 'bird', 'bell', 'bridge', 'gem', 'butterfly', 'candle'] },
  { name: 'Astronomer Roof', backdrop: 'hill', sky: ['#0f172a', '#312e81'], ground: '#111827', accent: '#c4b5fd', par: 120, motifs: ['rocket', 'moon', 'star', 'tower', 'gem', 'kite', 'owl', 'lantern'] },
  { name: 'Bakery Window', backdrop: 'market', sky: ['#5f370e', '#bc6c25'], ground: '#3d2408', accent: '#fefae0', par: 105, motifs: ['teapot', 'candle', 'hat', 'flower', 'bell', 'bottle', 'star', 'key'] },
  { name: 'Frozen Lake', backdrop: 'village', sky: ['#164e63', '#a5f3fc'], ground: '#e0f2fe', accent: '#f472b6', par: 100, motifs: ['pine', 'house', 'lantern', 'bird', 'star', 'hat', 'fish', 'bell'] },
  { name: 'Jungle Ruins', backdrop: 'forest', sky: ['#052e16', '#166534'], ground: '#04150a', accent: '#fbbf24', par: 120, motifs: ['tower', 'flower', 'butterfly', 'gem', 'bird', 'mushroom', 'key', 'shell'] },
  { name: 'Harbour Regatta', backdrop: 'harbor', sky: ['#0c4a6e', '#0284c7'], ground: '#082f49', accent: '#fef08a', par: 95, motifs: ['boat', 'flag', 'fish', 'anchor', 'shell', 'bird', 'sun', 'cloud'] },
  { name: 'Music Box Room', backdrop: 'stage', sky: ['#312e81', '#7c3aed'], ground: '#1e1b4b', accent: '#f9a8d4', par: 115, motifs: ['drum', 'bell', 'key', 'star', 'moon', 'hat', 'flower', 'gem'] },
  { name: 'Orchard Dusk', backdrop: 'downs', sky: ['#7c2d12', '#ea580c'], ground: '#431407', accent: '#fde68a', par: 100, motifs: ['house', 'flower', 'bird', 'butterfly', 'sun', 'kite', 'lantern', 'hat'] },
  { name: 'Crystal Cavern', backdrop: 'reef', sky: ['#1e1b4b', '#4338ca'], ground: '#0f0d2e', accent: '#67e8f9', par: 125, motifs: ['gem', 'mushroom', 'star', 'key', 'lantern', 'shell', 'owl', 'candle'] },
  { name: 'Paper Crane Bridge', backdrop: 'canal', sky: ['#831843', '#db2777'], ground: '#500724', accent: '#fce7f3', par: 115, motifs: ['bird', 'bridge', 'lantern', 'flower', 'fish', 'boat', 'moon', 'butterfly'] },
  { name: 'Sapphire Souk', backdrop: 'market', sky: ['#172554', '#1d4ed8'], ground: '#111827', accent: '#fbbf24', par: 118, motifs: ['gem', 'lantern', 'bottle', 'key', 'hat', 'bell', 'umbrella', 'teapot'] },
  { name: 'Aurora Fjord', backdrop: 'harbor', sky: ['#042f2e', '#0f766e'], ground: '#082f49', accent: '#a7f3d0', par: 122, motifs: ['boat', 'pine', 'star', 'fish', 'anchor', 'moon', 'lantern', 'bird'] },
  { name: 'Ember Conservatory', backdrop: 'garden', sky: ['#431407', '#9a3412'], ground: '#1c0a02', accent: '#fdba74', par: 116, motifs: ['flower', 'butterfly', 'candle', 'mushroom', 'teapot', 'bird', 'gem', 'lantern'] },
  { name: 'Midnight Carousel', backdrop: 'fair', sky: ['#2e1065', '#7c3aed'], ground: '#1e1b4b', accent: '#f0abfc', par: 124, motifs: ['wheel', 'balloon', 'drum', 'star', 'hat', 'kite', 'bell', 'flag'] },
  { name: 'Opal Grotto', backdrop: 'reef', sky: ['#134e4a', '#2dd4bf'], ground: '#042f2e', accent: '#fda4af', par: 126, motifs: ['shell', 'gem', 'fish', 'star', 'anchor', 'bottle', 'mushroom', 'candle'] },
  { name: 'Starlit Vineyard', backdrop: 'downs', sky: ['#1e1b4b', '#6d28d9'], ground: '#14532d', accent: '#fde68a', par: 120, motifs: ['house', 'flower', 'moon', 'star', 'bird', 'lantern', 'butterfly', 'bottle'] },
  { name: 'Clocktower Arcade', backdrop: 'terrace', sky: ['#111827', '#57534e'], ground: '#1c1917', accent: '#facc15', par: 128, motifs: ['tower', 'wheel', 'key', 'bell', 'lantern', 'hat', 'umbrella', 'flag'] },
  { name: 'Forged Postcard Vault', backdrop: 'stage', sky: ['#450a0a', '#991b1b'], ground: '#1f0505', accent: '#fde68a', par: 135, motifs: ['key', 'gem', 'owl', 'moon', 'star', 'hat', 'bell', 'candle'] },
  { name: 'Grand Menagerie', backdrop: 'fair', sky: ['#422006', '#b45309'], ground: '#290f02', accent: '#fde68a', par: 130, motifs: ['owl', 'hat', 'wheel', 'drum', 'balloon', 'bell', 'star', 'key'] },
  { name: 'Finale Fireworks', backdrop: 'hill', sky: ['#020617', '#1e293b'], ground: '#020617', accent: '#fda4af', par: 120, motifs: ['star', 'rocket', 'lantern', 'flag', 'moon', 'gem', 'kite', 'bell'] },
];

export const DIFFS_PER_SCENE = 8;
export const MOTIFS_PER_PANEL = 64;

// Small deterministic PRNG (mulberry32): same seed, same painted panel, on
// every machine and every run — the twin panels must differ only where a
// mutation says so.
export function rng(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PALETTE = [
  '#ef476f', '#ffd166', '#06d6a0', '#118ab2', '#f78c6b', '#c77dff',
  '#80ed99', '#ff9e6d', '#4cc9f0', '#f72585', '#ffe66d', '#90e0a8',
];

// Lay out one scene: a jittered 8x8 lattice of motifs inside the unit panel
// (coordinates 0..1), then choose 8 well-spread slots to mutate. Mutation
// kinds cycle through all 16 across the atlas, so every kind is used exactly
// 18 times over 36 scenes x 8 differences: (index * 8 + k) % 16 visits each
// residue 18 times because 36 scenes alternate the two halves of the cycle.
export function buildScene(index) {
  const spec = SCENES[index];
  const rand = rng(0x9e3779b9 ^ (index * 2654435761));
  const cols = 8;
  const rows = 8;
  const slots = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const jx = (rand() - 0.5) * 0.05;
      const jy = (rand() - 0.5) * 0.045;
      slots.push({
        id: r * cols + c,
        x: 0.07 + (c / (cols - 1)) * 0.86 + jx,
        y: 0.1 + (r / (rows - 1)) * 0.8 + jy,
        size: 0.034 + rand() * 0.016,
        motif: spec.motifs[Math.floor(rand() * spec.motifs.length)],
        color: PALETTE[Math.floor(rand() * PALETTE.length)],
        alt: PALETTE[Math.floor(rand() * PALETTE.length)],
        flip: rand() < 0.5,
        stripes: rand() < 0.35,
        pattern: Math.floor(rand() * 3),
        topper: Math.floor(rand() * 3),
        tilt: (rand() - 0.5) * 0.35,
        dim: false,
        halo: false,
        outline: false,
        shadowSide: 1,
      });
    }
  }
  // Pick 8 mutation slots with a minimum separation so differences never
  // crowd each other: shuffle candidate order, accept greedily. The 0.17
  // floor (down from 0.19 at 7 diffs) still keeps every pair of markers
  // from overlapping on the 8x8 lattice; Node verification records the
  // actual minimum separation across the atlas.
  const order = slots.map((s) => s.id);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const chosen = [];
  for (const id of order) {
    if (chosen.length >= DIFFS_PER_SCENE) break;
    const s = slots[id];
    if (chosen.every((o) => Math.hypot(o.x - s.x, o.y - s.y) > 0.17)) chosen.push(s);
  }
  // Fallback (never expected with this lattice): fill from the shuffled rest.
  for (const id of order) {
    if (chosen.length >= DIFFS_PER_SCENE) break;
    if (!chosen.includes(slots[id])) chosen.push(slots[id]);
  }
  const diffs = chosen.map((slot, k) => ({
    slotId: slot.id,
    kind: MUTATION_KINDS[(index * DIFFS_PER_SCENE + k) % MUTATION_KINDS.length],
    x: slot.x,
    y: slot.y,
    r: Math.max(0.055, slot.size * 1.15),
  }));
  const tier = index < 12 ? TIERS[0] : index < 24 ? TIERS[1] : TIERS[2];
  return { index, spec, slots, diffs, tier, par: Math.round(spec.par * tier.parScale) };
}

export function buildAtlas() {
  return SCENES.map((_, i) => buildScene(i));
}

// The volume ledger, computed from the data itself so the header pills, the
// title and the Node sanity check can never disagree.
export function ledger() {
  const atlas = buildAtlas();
  const kindsUsed = new Set();
  let diffs = 0;
  for (const scene of atlas) {
    diffs += scene.diffs.length;
    for (const d of scene.diffs) kindsUsed.add(d.kind);
  }
  return {
    scenes: atlas.length,
    differences: diffs,
    mutationKinds: kindsUsed.size,
    modes: MODES.length,
    stars: atlas.length * 3,
    motifsPerPanel: MOTIFS_PER_PANEL,
    motifsTotal: atlas.length * MOTIFS_PER_PANEL,
  };
}
