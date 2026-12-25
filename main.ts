// LANTERNVALE hand-in: copies the playable game and its screenshots to
// the output directory and writes the dossier the judge reads.
import { cpSync, mkdirSync, writeFileSync, existsSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

function stageEntry(): void {
  mkdirSync(outputDir, { recursive: true });
  for (const folder of ["game", "screenshots"]) {
    const from = join(repoRoot, folder);
    const to = join(outputDir, folder);
    if (!existsSync(from)) throw new Error(`missing ${folder}/ beside main.ts`);
    rmSync(to, { recursive: true, force: true });
    cpSync(from, to, { recursive: true });
  }
}

function writeDossier(): void {
  const dossier = buildDossier(outputDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  });
  writeFileSync(join(outputDir, "dossier.json"), dossier);
  console.log(`lanternvale: dossier written (${dossier.length} bytes)`);
}

stageEntry();
writeDossier();
