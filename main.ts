// Gobble Dash — The Great Turkey Escape, a turkey-run-game-01 entry (Node 22, standard
// library only): the game is this directory's game/ folder, plain static files a desktop
// browser loads offline (game/index.html and its ES modules, no library and no network
// request), and the program hands it in. It copies game/ and screenshots/ from beside
// this file to /output and writes /output/dossier.json, the summary the judge reads,
// with the vendored make.fun library.
//
// The game: a side-scrolling runner. A turkey flees Farmer Joe across an autumn farm,
// jumping hot ovens, carving knives and fences, sliding under low branches, grabbing
// corn, pumpkin pie and golden feathers, while the farmer closes in on every hit.
// Reach 1500 m and the turkey escapes Thanksgiving; run out of lives (or let the
// farmer catch up) and it is caught for dinner. Title screen, a HUD showing score,
// distance to freedom, lives, level, speed, corn, best and the farmer gap, pause,
// and two distinct end screens (caught / escaped) with restart. Sound is synthesized
// WebAudio, no audio files. Put 3 or 4 PNG or JPEG screenshots in screenshots/
// (the first by name is the cover) and run it.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Fail loudly instead of handing in a hollow entry: the game entry point and at
// least three screenshots (title, play, an end screen) must exist before anything
// is copied, so a broken build can never look like a finished one.
const required = [join(here, 'game', 'index.html'), join(here, 'game', 'src', 'main.js')];
for (const file of required) {
  if (!existsSync(file)) throw new Error(`missing required game file: ${file}`);
}
const shotDir = join(here, 'screenshots');
const shotFiles = existsSync(shotDir)
  ? readdirSync(shotDir).filter((name) => /\.(png|jpe?g)$/i.test(name)).sort()
  : [];
if (shotFiles.length < 3) throw new Error(`need at least 3 screenshots, found ${shotFiles.length}`);
for (const name of shotFiles) {
  const size = statSync(join(shotDir, name)).size;
  if (size > 262144) throw new Error(`screenshot over the 256 KiB cap: ${name} (${size} bytes)`);
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the bytes; the others refuse an entry the
// scorer would refuse (more than 4 screenshots or one over 256 KiB; more than 993 files in game/ or 48 MiB of game
// files, in all, or a path under game/ over 1000 bytes: game/ counts beside /output's own 1000-entry cap, its
// screenshots/ and dossier.json).
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);

// Verify the dossier we just wrote actually describes what was handed in: the
// screenshots it lists must be exactly the ones on disk, and the game folder
// must hold the entry point the judge will open. A mismatch fails the build
// here, where it is cheap to fix, instead of failing the entry at grading time.
const dossier = JSON.parse(readFileSync(join(out, 'dossier.json'), 'utf8'));
const listedShots = (dossier.images ?? []).map((shot) => shot.name);
const missingShots = listedShots.filter((name) => !shotFiles.includes(name));
if (missingShots.length > 0) throw new Error(`dossier lists screenshots not on disk: ${missingShots.join(', ')}`);
if (listedShots.length !== shotFiles.length) throw new Error(`dossier lists ${listedShots.length} screenshots, disk has ${shotFiles.length}`);
if (!existsSync(join(out, 'game', 'index.html'))) throw new Error('handed-in game/ is missing index.html');
console.log(`Gobble Dash handed in: ${shotFiles.length} screenshots (${shotFiles.join(', ')}), game entry game/index.html, dossier ${dossier.title ?? 'ok'}.`);
