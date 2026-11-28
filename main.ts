// A working turkey-run-game-01 entry (Node 22, standard library only): the game is
// this directory's game/ folder, plain static files a desktop browser loads offline
// (game/index.html, its style sheet and its ES modules, no library and no network
// request), and the program hands it in. It copies game/ and screenshots/ from beside
// this file to /output and writes /output/dossier.json, the summary the judge reads,
// with the vendored make.fun library. Turkey Run is a side-scrolling escape: the
// turkey runs from the farmyard to the kitchen door, jumping fences, hay bales and
// ovens, ducking low branches, eating corn and keeping ahead of the farmer, who
// closes in on every stumble. Title, play, paused, caught and escaped screens, a
// HUD of score, distance, lives and the farmer's gap, and synthesized WebAudio
// sounds. Put 3 or 4 PNG or JPEG screenshots of the game in screenshots/ (the first
// by name is the cover) and run it.
//
// Serve it locally with any static server pointed at game/, then open index.html.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const rootDir = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function copyTree(from, to) {
  cpSync(join(rootDir, from), join(outputDir, to), { recursive: true });
}

mkdirSync(outputDir, { recursive: true });
copyTree('game', 'game');
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
if (existsSync(join(rootDir, 'screenshots'))) copyTree('screenshots', 'screenshots');

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the bytes;
// the others refuse an entry the scorer would refuse (more than 4 screenshots or one
// over 256 KiB; more than 993 files in game/ or 48 MiB of game files, in all, or a
// path under game/ over 1000 bytes: game/ counts beside /output's own 1000-entry cap,
// its screenshots/ and dossier.json).
writeFileSync(
  join(outputDir, 'dossier.json'),
  buildDossier(outputDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);

console.log('turkey run: handed game/ and screenshots/ to', outputDir);
