// Moonlit Menagerie — Prism Peep spot-the-difference hand-in program.
// Ledger: 36 scenes, 288 differences, 16 mutation kinds, 6 modes, 108 stars.
//
// Node 22, standard library only. The game itself is the static site under
// game/ (index.html plus its ES modules and stylesheet; it loads nothing from
// the network and needs no build step). This program copies game/ and
// screenshots/ from beside itself into the output directory and writes
// dossier.json there with buildDossier from the vendored make.fun library,
// which is the summary the judge reads.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// The program is deterministic: two runs over the same repository write the
// same bytes, because it only copies files and serialises the dossier.

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps, mirrored so a local run refuses exactly what the gate
// would refuse: at most 4 screenshots of 256 KiB each, at most 993 entries
// and 48 MiB under game/, no game path over 1000 UTF-8 bytes, and the
// dossier text capped at 160 KiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree(name: string): void {
  const from = join(repoRoot, name);
  if (!existsSync(from)) return;
  cpSync(from, join(outputDir, name), { recursive: true });
}

// Preflight: fail loudly here, where the maker can read it, rather than
// handing the grader a tree with no game page or the wrong shot count.
if (!existsSync(join(repoRoot, 'game', 'index.html'))) {
  console.error('main.ts: game/index.html is missing beside main.ts');
  process.exit(1);
}
const shotCount = existsSync(join(repoRoot, 'screenshots'))
  ? readdirSync(join(repoRoot, 'screenshots')).filter((f) => !f.startsWith('.')).length
  : 0;
if (shotCount < 3 || shotCount > 4) {
  console.error(`main.ts: screenshots/ holds ${shotCount} files, the gate wants 3 or 4`);
  process.exit(1);
}

mkdirSync(outputDir, { recursive: true });
copyTree('game');
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
copyTree('screenshots');

try {
  const dossier = buildDossier(outputDir, caps);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  const bytes = Buffer.byteLength(dossier, 'utf8');
  console.log(`main.ts: dossier.json written (${bytes} bytes, ${shotCount} screenshots)`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  console.error('main.ts: check screenshot size/count and game/ file caps, then re-run');
  process.exitCode = 1;
}
