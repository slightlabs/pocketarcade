// Fails if the production build grows past its budget (gzip sizes).
// Run after `npm run build`.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const BUDGET = {
  /** Code needed before any game loads (entry JS + CSS). */
  shellKB: 150,
  /** Any single game chunk. */
  chunkKB: 16,
  /** A shared pack that loads after the first page: a language, or every game's preview drawing. */
  packKB: 36,
  /** Everything precached for offline use. */
  totalKB: 1300,
};

const dir = 'dist/assets';
const files = readdirSync(dir).filter((f) => /\.(js|css)$/.test(f));
const gz = (f) => gzipSync(readFileSync(join(dir, f))).length / 1024;
const html = readFileSync('dist/index.html', 'utf8');
const shell = files.filter((f) => html.includes(f));
const isPack = (f) => /\.pack-/.test(f);
const chunks = files.filter((f) => !shell.includes(f) && f.endsWith('.js') && !isPack(f) && !/^workbox|^registerSW/.test(f));
const packs = files.filter(isPack).map((f) => [f, gz(f)]).sort((a, b) => b[1] - a[1]);

const shellKB = shell.reduce((n, f) => n + gz(f), 0);
const total = files.reduce((n, f) => n + gz(f), 0);
const biggest = chunks.map((f) => [f, gz(f)]).sort((a, b) => b[1] - a[1]);

const rows = [
  ['App shell', shellKB, BUDGET.shellKB],
  [`Largest game chunk (${biggest[0]?.[0] ?? '-'})`, biggest[0]?.[1] ?? 0, BUDGET.chunkKB],
  [`Largest shared pack (${packs[0]?.[0] ?? '-'})`, packs[0]?.[1] ?? 0, BUDGET.packKB],
  ['All JS + CSS', total, BUDGET.totalKB],
];
let failed = false;
for (const [name, kb, max] of rows) {
  const over = kb > max;
  failed ||= over;
  console.log(`${over ? '✗' : '✓'} ${name}: ${kb.toFixed(1)} kB gzip (budget ${max} kB)`);
}
if (failed) {
  console.error('\nBundle budget exceeded. Trim the code, or raise the budget in scripts/check-size.mjs on purpose.');
  process.exit(1);
}
