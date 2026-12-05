// KESTREL REACH — the hand-in program for the make.fun space exploration
// bounty (Node 22, standard library only).
//
// The game lives in game/ beside this file: plain static files a desktop
// browser opens offline (game/index.html and its ES modules, no library,
// no network request). This program hands it in: it copies game/ and
// screenshots/ into /output and writes /output/dossier.json, the summary
// the judge reads, using the vendored make.fun library
// (vendor/makefun-game.ts, the kit's copy, unchanged).
//
// Before copying it checks the pieces itself — the page is there and fits
// its cap, screenshots/ holds 3 or 4 images inside their cap — so a broken
// entry fails loudly here instead of silently in the grader.
//
// Serve the game locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the gate enforces, as the kit's library names them.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

// ---- Pre-flight: the page and the screenshots, checked before any copy.
const indexPath = join(repoRoot, 'game', 'index.html');
if (!existsSync(indexPath)) fail('game/index.html is missing (the page a browser opens, at game/\'s root)');
if (statSync(indexPath).size > 1048576) fail('game/index.html is over 1 MiB');

const shotsDir = join(repoRoot, 'screenshots');
if (!existsSync(shotsDir)) fail('screenshots/ is missing (it holds 3 or 4 renders of the game)');
const shots = readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort();
if (shots.length < 3 || shots.length > 4) fail(`screenshots/ holds ${shots.length} images (the entry needs 3 or 4)`);
for (const name of shots) {
  if (statSync(join(shotsDir, name)).size > caps.screenshots.max_bytes) {
    fail(`screenshots/${name} is over ${caps.screenshots.max_bytes} bytes`);
  }
}

// ---- Hand over: copy game/ and screenshots/, then write the dossier.
mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
cpSync(shotsDir, join(outputDir, 'screenshots'), { recursive: true });

try {
  writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, caps));
} catch (err) {
  if (err instanceof DossierError) fail(`no dossier.json written: ${err.message}`);
  throw err;
}
console.log(`main.ts: handed in ${shots.length} screenshots, dossier written to ${join(outputDir, 'dossier.json')}`);
