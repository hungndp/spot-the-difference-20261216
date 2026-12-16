# Moonlit Menagerie — Prism Peep Spot-the-Difference: 28 Scenes, 196 Differences, 14 Mutation Kinds, 5 Modes

[![make.fun](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/hungndp/spot-the-difference-20261216/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/hungndp/spot-the-difference-20261216/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)

A spot-the-difference game about a travelling night menagerie. Each of the
**28 painted scenes** hides **7 differences** between the original postcard
and its twin — **196 differences** in all, made by **14 mutation kinds**
(recolour, vanish, grow, shrink, mirror-flip, stripe-toggle, slide-sideways,
lamp-out, swap-topper, double, tilt, pattern-swap, halo-ring, hue-drift),
each used exactly 14 times across the atlas.

**Signature mechanic — Prism Peep:** hold `P` (or the button) and a prism
wash sweeps the panels; only the true differences catch rainbow halos.
Free in most modes, rationed to 3 charges per scene in Prism Trial.

## Modes (5)

- **Atlas Tour** — all 28 scenes in order, 3 stars each (84 total), par times
- **Sprint 90s** — one scene against a ninety-second clock, combo scoring
- **Zen Hunt** — no timer, no hearts, unlimited hints
- **Prism Trial** — only 3 Prism Peeps per scene; spend them well
- **Moon Marathon** — chain the atlas against one long clock per scene

## Play

Static files, no build step, no network: serve `game/` with any static HTTP
server (or open `game/index.html` in desktop Chrome) and click either panel
where the pictures differ. Keys: `H` hint, hold `P` Prism Peep, `1`–`5`
modes, `N` next scene, `R` restart, `M` sound.

All art is procedural canvas painting (33 motif painters, seeded layouts —
the same scene paints identically on every machine, so the twins differ only
where a mutation says so) and all sound is synthesized WebAudio.

## Layout

- `game/index.html` + `game/styles.css` — the page and its night-market frame
- `game/src/scenes.js` — atlas data, seeded scene builder, volume ledger
- `game/src/paint.js` — backdrop horizons, 33 motif painters, 14 mutations
- `game/src/engine.js` — modes, timer, hearts, combo, hints, stars
- `game/src/ui.js` — rendering, markers, atlas map, input, sound
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to the output
  directory and writes `dossier.json` via `vendor/makefun-game.ts`

MIT licensed; see `LICENSE`.
