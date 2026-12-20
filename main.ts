// COLDCHAIN hand-in program for the make.fun best-flight-game bounty.
// Copies the static game and its screenshots into the output directory and
// writes the dossier with the kit library, byte-identical on every run —
// the plasma arrives the same way every night, or Mara hears about it.

import { cpSync, mkdirSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const SHOTS = ['1-cover.jpg', '2-title.jpg', '3-play.jpg', '4-end.jpg'];

function handIn(): void {
  mkdirSync(outDir, { recursive: true });
  // the cover is sortie 9's final approach; fail loudly if any shot is missing
  for (const shot of SHOTS) {
    const shotPath = join(here, 'screenshots', shot);
    if (!existsSync(shotPath)) {
      throw new Error(`missing screenshots/${shot} — regenerate before hand-in`);
    }
    const shotBytes = statSync(shotPath).size;
    if (shotBytes > 262144) {
      throw new Error(`screenshots/${shot} is ${shotBytes} bytes, over the 262144 cap`);
    }
  }
  for (const part of ['game', 'screenshots']) {
    const from = join(here, part);
    if (!existsSync(from)) throw new Error(`missing ${part}/ beside main.ts`);
    cpSync(from, join(outDir, part), { recursive: true });
  }
  const dossier = buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  });
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log(`coldchain handed in: game + screenshots + dossier.json (${dossier.length} bytes) -> ${outDir}`);
}

handIn();
