import * as fs from 'node:fs';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const project = fileURLToPath(new URL('.', import.meta.url));
const output = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');
const folders = ['game', 'screenshots'];
for (const folder of folders) {
  const source = resolve(project, folder);
  const destination = resolve(output, folder);
  if (source === destination || destination.startsWith(source + (process.platform === 'win32' ? '\\' : '/'))) {
    throw new Error('Choose an output directory outside the game and screenshot folders.');
  }
}
fs.mkdirSync(output, { recursive: true });
for (const folder of folders) {
  fs.cpSync(join(project, folder), join(output, folder), { recursive: true });
}
const dossier = buildDossier(output, {
  text_max_bytes: 160 * 1024,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
});
fs.writeFileSync(join(output, 'dossier.json'), dossier);
console.log(`Hand-in complete. Wrote game/, screenshots/ and dossier.json (${dossier.length} bytes).`);
