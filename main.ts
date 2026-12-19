// Aurora Rings — Sky Courier: hand-in program (Node 22+, standard library only).
//
// The entry is the static game in game/ (open game/index.html in a desktop
// browser; it plays offline with keyboard and mouse) plus the screenshots in
// screenshots/. This program copies both folders into the output directory —
// /output in the grader, or MAKEFUN_OUTPUT_DIR when run locally — and writes
// dossier.json there with the vendored make.fun library, which is the summary
// the judge reads.
//
// Local check:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps: dossier text, screenshot count/size, and the game tree's
// entry count, total bytes and longest path.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function handIn(): void {
  // Fail loudly here, with a readable reason, rather than deep inside the
  // dossier builder when a folder is missing.
  for (const folder of ['game', 'screenshots']) {
    if (!existsSync(join(repoRoot, folder))) {
      throw new Error(`aurora-rings-flight: ${folder}/ is missing beside main.ts`);
    }
  }
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
  mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
  cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
  const dossier = buildDossier(outputDir, caps);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log(
    `aurora-rings-flight: game/, screenshots/ and dossier.json `
    + `(${dossier.length.toLocaleString('en-US')} bytes) written to ${outputDir}`,
  );
}

try {
  handIn();
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`aurora-rings-flight: dossier refused — ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
