// Captures marketing media from the real app:
//   public/shots/<id>.jpg         screenshot of each game, for its page (scripts/build-pages.mjs)
//   public/og/<id>.jpg            1200x630 link preview for each game
//   public/og-image.png          1200x630 link-preview image
//   docs/media/social-preview.png 1280x640 GitHub social preview (upload in repo Settings)
//   docs/media/games.png          screenshot grid of every game
//   docs/media/demo.gif           short phone gameplay loop
//
// Usage: npm run media              everything
//        npm run media -- --pages              only the per-game images
//        npm run media -- --pages sum-bridge   only these games' images (after adding a game)
// (set CHROME_PATH if Chrome isn't at /usr/bin/google-chrome)
//
// Gameplay is planned with the games' own logic modules (loaded from the Vite
// dev server) and a fixed browser clock, so the demo never shows a failed run.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { createServer } from 'vite';
import { chromium } from 'playwright-core';
import gifenc from 'gifenc';

const { GIFEncoder, applyPalette, quantize } = gifenc;

const PORT = Number(process.env.PORT) || 5199;
const URL = `http://localhost:${PORT}/`;
const FIXED_TIME = new Date('2026-12-04T10:00:00');

mkdirSync('docs/media', { recursive: true });

// ---------------------------------------------------------------- helpers
function decodePng(buf) {
  // Minimal decoder for Chrome screenshots: 8-bit RGB/RGBA, non-interlaced.
  let pos = 8;
  let width = 0;
  let height = 0;
  let colorType = 0;
  const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString('ascii', pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      colorType = data[9];
      if (data[8] !== 8 || data[12] !== 0) throw new Error('Unsupported PNG');
    } else if (type === 'IDAT') idat.push(data);
    pos += 12 + len;
  }
  const bpp = colorType === 6 ? 4 : 3;
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * bpp;
  const out = new Uint8Array(width * height * 4);
  const prev = new Uint8Array(stride);
  const cur = new Uint8Array(stride);
  for (let y = 0; y < height; y++) {
    const f = raw[y * (stride + 1)];
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? cur[x - bpp] : 0;
      const b = prev[x];
      const c = x >= bpp ? prev[x - bpp] : 0;
      let v = line[x];
      if (f === 1) v += a;
      else if (f === 2) v += b;
      else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      cur[x] = v & 255;
    }
    for (let x = 0; x < width; x++) {
      const o = (y * width + x) * 4;
      out[o] = cur[x * bpp];
      out[o + 1] = cur[x * bpp + 1];
      out[o + 2] = cur[x * bpp + 2];
      out[o + 3] = 255;
    }
    prev.set(cur);
  }
  return { width, height, data: out };
}

function writeGif(path, frames) {
  const { width, height } = frames[0];
  // One shared palette (sampled from all frames) keeps colours stable.
  const sampleStep = 7;
  const sample = new Uint8Array(Math.ceil((width * height) / sampleStep) * 4 * frames.length);
  let si = 0;
  for (const f of frames)
    for (let i = 0; i < width * height; i += sampleStep) {
      sample.set(f.data.subarray(i * 4, i * 4 + 4), si);
      si += 4;
    }
  const palette = quantize(sample.subarray(0, si), 255);
  const transparentIndex = palette.length;
  const fullPalette = [...palette, [0, 0, 0]];
  const gif = GIFEncoder();
  let prev = null;
  frames.forEach((f, n) => {
    const index = applyPalette(f.data, palette);
    if (prev) {
      // Unchanged pixels become transparent so only changes are stored.
      for (let i = 0; i < index.length; i++) if (index[i] === prev[i]) index[i] = transparentIndex;
    }
    gif.writeFrame(index, width, height, {
      palette: fullPalette,
      delay: f.delay,
      transparent: n > 0,
      transparentIndex,
      dispose: 1,
      repeat: 0,
    });
    if (!prev) prev = applyPalette(f.data, palette);
    else {
      const full = applyPalette(f.data, palette);
      prev = full;
    }
  });
  gif.finish();
  writeFileSync(path, gif.bytes());
}

const chromePath = process.env.CHROME_PATH ?? (existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined);

// ---------------------------------------------------------------- start
const server = await createServer({ server: { port: PORT, strictPort: true }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch({ executablePath: chromePath, headless: true });

async function newPhone(scale = 2, size = { width: 390, height: 700 }) {
  const ctx = await browser.newContext({ viewport: size, deviceScaleFactor: scale, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  await page.clock.setFixedTime(FIXED_TIME);
  // Skip the "ready to work offline" banner and seed a modest streak for the home screen.
  await page.addInitScript(() => {
    localStorage.setItem(
      'pocketarcade:v1:streaks',
      JSON.stringify({ play: { count: 4, best: 6, last: '2026-12-03' } }),
    );
  });
  return { ctx, page };
}

async function openGame(page, id) {
  await page.goto(`${URL}#/play/${id}`);
  await page.getByRole('button', { name: 'Start', exact: true }).waitFor();
}

const press = (page, key) => page.keyboard.press(key);

/**
 * Start Glowtail and steer it towards the nearest orb for `ms`, like a finger
 * dragging ahead of it (via the dev-only state hook). Resolves with orbs eaten.
 */
/** Mirror flips that solve Prism slot `slot` from its scrambled start. */
async function planPrism(page, slot) {
  return page.evaluate(async (slot) => {
    const P = await import('/src/games/prism/logic.ts');
    const { createRng } = await import('/src/games/shared/math.ts');
    const { dailySeed } = await import('/src/games/shared/daily.ts');
    const pz = P.generatePuzzle(P.DAILY_SPECS[slot], createRng(dailySeed() * 31 + slot));
    const flips = [];
    pz.cells.forEach((c, i) => c.kind === 'mirror' && c.slash !== pz.solution.get(i) && flips.push(i));
    const mixed = pz.cells.some((c) => c.kind === 'target' && [3, 5, 6, 7].includes(c.need));
    return { size: pz.size, flips, mixed };
  }, slot);
}

async function tapCell(page, size, idx) {
  const box = await page.locator('canvas').boundingBox();
  const pad = (16 / 480) * box.width;
  const cell = (box.width - 2 * pad) / size;
  const x = box.x + pad + ((idx % size) + 0.5) * cell;
  const y = box.y + pad + (Math.floor(idx / size) + 0.5) * cell;
  await page.touchscreen.tap(x, y);
}

// ---------------------------------------------------------------- 1. game shots
const shots = {};
const pagesOnly = process.argv.includes('--pages');
const only = pagesOnly ? process.argv.slice(process.argv.indexOf('--pages') + 1) : [];
if (!only.length) {
  const { page } = await newPhone(2);

  await openGame(page, 'snake');
  await press(page, 'Space');
  await page.waitForTimeout(500);
  await press(page, 'ArrowUp');
  await page.waitForTimeout(450);
  await press(page, 'ArrowRight');
  await page.waitForTimeout(250);
  shots.snake = await page.locator('canvas').screenshot();

  await openGame(page, 'brick-breaker');
  await press(page, 'Space');
  await press(page, 'Space');
  await page.waitForTimeout(1300);
  shots['brick-breaker'] = await page.locator('canvas').screenshot();

  await openGame(page, 'pong');
  await press(page, 'Space');
  await page.waitForTimeout(1700);
  shots.pong = await page.locator('canvas').screenshot();

  // Gem Quarry: a mid-game board with a few stones dropped in.
  await openGame(page, 'gem-quarry');
  await press(page, 'Space');
  for (let i = 0; i < 45; i++) {
    await press(page, ['ArrowLeft', 'ArrowDown', 'ArrowLeft', 'ArrowDown', 'ArrowRight', 'ArrowDown'][i % 6]);
    await page.waitForTimeout(i < 39 ? 30 : 260);
  }
  shots['gem-quarry'] = await page.locator('canvas').screenshot();

  // 2048: a mid-game board, climbing towards the 2048 tile.
  await openGame(page, '2048');
  await press(page, 'Space');
  await page.evaluate(() => {
    const s = window.__merge2048();
    const rows = [
      [2, 4, 8, 16],
      [32, 64, 128, 256],
      [512, 1024, 2, 4],
      [8, 16, 32, 64],
    ];
    s.board = rows.flat();
    s.score = 1836;
    s.moves = 24;
    s.maxTile = 1024;
  });
  await page.waitForTimeout(300);
  shots['2048'] = await page.locator('canvas').screenshot();

  // Glow Chain: a mid-game stack with the next pair falling.
  await openGame(page, 'glow-chain');
  await press(page, 'Space');
  await page.evaluate(() => {
    const s = window.__chainState();
    const rows = ['..4...', '.13...', '.2431.', '22431.', '313441', '213221', '114332'];
    s.board.fill(0);
    rows.forEach((r, i) => [...r].forEach((ch, c) => (s.board[(12 - rows.length + i) * 6 + c] = ch === '.' ? 0 : Number(ch))));
    s.pair = { col: 2, row: 1, rot: 1, a: 2, b: 4 };
  });
  await page.waitForTimeout(500);
  shots['glow-chain'] = await page.locator('canvas').screenshot();

  // Block Fit: a board part-way through, with a row about to clear.
  await openGame(page, 'block-fit');
  await press(page, 'Space');
  await page.evaluate(() => {
    const s = window.__fitState();
    const rows = ['........', '........', '..4.....', '..44..2.', '1.6..722', '15663.77', '1556337.', '3311.554'];
    rows.forEach((r, y) => [...r].forEach((ch, x) => (s.board[y * 8 + x] = ch === '.' ? 0 : Number(ch))));
    s.tray = [{ shape: 9, color: 6 }, { shape: 14, color: 3 }, { shape: 3, color: 2 }];
  });
  await page.waitForTimeout(400);
  shots['block-fit'] = await page.locator('canvas').screenshot();

  // Solitaire: a fresh deal after the cards have glided out, with a few cards drawn.
  await openGame(page, 'solitaire');
  await press(page, 'Space');
  await page.waitForTimeout(400);
  await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(1200);
  shots.solitaire = await page.locator('canvas').screenshot();

  // Sudoku: a puzzle with a few numbers filled in and a cell selected.
  await openGame(page, 'sudoku');
  await press(page, 'Space');
  await page.evaluate(() => {
    const s = window.__sudokuState();
    let n = 0;
    for (let i = 0; i < 81 && n < 6; i++) if (!s.values[i]) { s.values[i] = s.solution[i]; n++; }
    s.selected = s.values.indexOf(0);
    s.notes[s.values.indexOf(0, s.selected + 1)] = (1 << 2) | (1 << 6) | (1 << 7);
    s.time = 94;
  });
  await page.waitForTimeout(400);
  shots.sudoku = await page.locator('canvas').screenshot();

  // Mahjong: a few pairs cleared and a hint showing.
  await openGame(page, 'mahjong');
  await press(page, 'Space');
  await page.evaluate(() => {
    const s = window.__mahjongState();
    for (const [a, b] of s.solution.slice(0, 4)) for (const id of [a, b]) s.tiles[id].gone = true;
  });
  await page.keyboard.press('ArrowUp');
  await page.waitForTimeout(500);
  shots.mahjong = await page.locator('canvas').screenshot();

  // Mines: one tap opens an area, and a couple of flags.
  await openGame(page, 'mines');
  await press(page, 'Space');
  await page.evaluate(() => {
    const s = window.__minesState();
    window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
    void s;
  });
  await press(page, 'Space');
  await page.waitForTimeout(600);
  await page.evaluate(() => {
    const s = window.__minesState();
    let n = 0;
    s.mine.forEach((m, i) => {
      if (m && n < 3 && s.open.some((o, j) => o && Math.abs((j % s.cols) - (i % s.cols)) <= 1 && Math.abs(Math.floor(j / s.cols) - Math.floor(i / s.cols)) <= 1)) {
        s.flag[i] = true;
        n++;
      }
    });
  });
  await page.waitForTimeout(400);
  shots.mines = await page.locator('canvas').screenshot();

  // Bubble Pop: aiming up and to the left.
  await openGame(page, 'bubble-pop');
  await press(page, 'Space');
  await page.evaluate(() => (window.__bubbleState().angle = 2.0));
  await page.waitForTimeout(400);
  shots['bubble-pop'] = await page.locator('canvas').screenshot();

  // Word Search: two words found.
  await openGame(page, 'word-search');
  await press(page, 'Space');
  await page.evaluate(() => {
    const s = window.__wordState();
    s.words[0].found = true;
    s.words[2].found = true;
    s.time = 41;
  });
  await page.waitForTimeout(400);
  shots['word-search'] = await page.locator('canvas').screenshot();

  // Lumo Leap: run into the first world and grab the opening sparks.
  await openGame(page, 'lumo-leap');
  await press(page, 'Space');
  await page.waitForTimeout(1900); // let the world title card fade
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(420);
  await page.keyboard.down(' ');
  await page.waitForTimeout(260);
  await page.keyboard.up(' ');
  await page.waitForTimeout(150);
  await page.keyboard.up('ArrowRight');
  shots['lumo-leap'] = await page.locator('canvas').screenshot();

  // Dino Chomp: run into Fern Forest and bite the crate.
  await openGame(page, 'dino-chomp');
  await press(page, 'Space');
  await page.waitForTimeout(1900);
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(500);
  await page.keyboard.up('ArrowRight');
  await page.waitForTimeout(250);
  await press(page, 'ArrowDown');
  await page.waitForTimeout(70);
  shots['dino-chomp'] = await page.locator('canvas').screenshot();

  // Prism: solve puzzles until one with colour mixing, then show it nearly solved.
  await openGame(page, 'prism');
  await press(page, 'Space');
  for (let slot = 0; slot < 5; slot++) {
    const plan = await planPrism(page, slot);
    const showcase = plan.mixed || slot === 3;
    const toTap = showcase ? plan.flips.slice(0, -1) : plan.flips;
    for (const i of toTap) {
      await tapCell(page, plan.size, i);
      await page.waitForTimeout(80);
    }
    if (showcase) break;
    await page.waitForTimeout(1400); // celebration, then next puzzle loads
  }
  await page.waitForTimeout(200);
  shots.prism = await page.locator('canvas').screenshot();

  const tapAt = async (x, y) => {
    const box = await page.locator('canvas').boundingBox();
    await page.touchscreen.tap(box.x + (x / 360) * box.width, box.y + (y / 640) * box.height);
    await page.waitForTimeout(90);
  };

  // Lumen Ward: a small maze of towers holding back wave 6.
  await openGame(page, 'lumen-ward');
  await press(page, 'Space');
  await page.evaluate(async () => {
    const L = await import('/src/games/lumen-ward/logic.ts');
    const s = window.__wardState();
    s.gold = 9999;
    const plan = [
      ['beam', 1, 3], ['frost', 2, 3], ['beam', 3, 3], ['pulse', 4, 3], ['beam', 5, 3], ['prism', 6, 3],
      ['beam', 3, 7], ['pulse', 4, 7], ['beam', 5, 7], ['frost', 6, 7], ['beam', 7, 7], ['prism', 8, 7],
      ['pulse', 2, 10], ['beam', 4, 10],
    ];
    for (const [k, c, r] of plan) L.build(s, k, c, r);
    L.upgrade(s, 4, 3);
    L.upgrade(s, 4, 7);
    L.upgrade(s, 3, 3);
    s.gold = 86;
    s.wave = 5;
    L.startWave(s);
  });
  await page.waitForTimeout(11000);
  shots['lumen-ward'] = await page.locator('canvas').screenshot();

  // Bloom: a few rounds into a game on Normal.
  await openGame(page, 'bloom');
  await press(page, 'Space');
  await page.evaluate(async () => {
    const B = await import('/src/games/bloom/logic.ts');
    const s = window.__bloomState();
    let seed = 7;
    const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (const i of [16, 32, 18, 30, 24, 10]) if (s.board[i] === B.EMPTY) B.plant(s, i, rng);
  });
  await page.waitForTimeout(1500);
  shots.bloom = await page.locator('canvas').screenshot();

  // Ember Front: after an opening move each, with a unit selected to show its options.
  await openGame(page, 'ember-front');
  await press(page, 'Space');
  const ember = (c, r) => tapAt(((360 - 64 * 5) / 2) + c * 64 + 32, 58 + r * 64 + 32);
  const mine = () =>
    page.evaluate(() => window.__emberState().units.filter((u) => u.side === 0 && u.hp > 0).map((u) => ({ c: u.c, r: u.r, kind: u.kind })));
  {
    const units = await mine();
    const front = units.find((u) => u.kind === 'guard') ?? units[0];
    await ember(front.c, front.r);
    await ember(front.c, front.r - 1);
    if (await page.evaluate(() => window.__emberState().turn === 0)) await tapAt(20 + 110 + 105, 640 - 58 + 23);
    await page.waitForTimeout(1800);
    const next = (await mine()).find((u) => u.kind === 'archer') ?? (await mine())[1];
    await ember(next.c, next.r);
    await page.waitForTimeout(300);
  }
  shots['ember-front'] = await page.locator('canvas').screenshot();

  // Market Day: a few days in, with cloth in the cart and news on the board.
  await openGame(page, 'market-day');
  await press(page, 'Space');
  await page.evaluate(async () => {
    const M = await import('/src/games/market-day/logic.ts');
    const s = window.__marketState();
    M.buyMax(s, 0);
    M.nextDay(s);
    M.sellAll(s, 0);
    M.buyMax(s, 1);
    for (let d = 0; d < 3 && !M.knownEvents(s).length; d++) M.nextDay(s);
    M.nextDay(s);
  });
  await page.waitForTimeout(500);
  shots['market-day'] = await page.locator('canvas').screenshot();

  // Three Lanes: five rounds in, with the next card picked.
  await openGame(page, 'three-lanes');
  await press(page, 'Space');
  {
    const handX = (360 - 36 * 9 - 4 * 8) / 2;
    const card = (n) => tapAt(handX + (n - 1) * 40 + 18, 556);
    const laneW = (360 - 24 - 16) / 3;
    const lane = (i) => tapAt(12 + i * (laneW + 8) + laneW / 2, 200);
    for (const [c, l] of [[9, 0], [2, 1], [6, 2], [1, 1], [8, 2]]) {
      await card(c);
      await lane(l);
      await page.waitForTimeout(900);
    }
    await card(7);
    await page.waitForTimeout(300);
  }
  shots['three-lanes'] = await page.locator('canvas').screenshot();

  // Drift Garden: today's second garden, one seed planted and the rest on their way.
  await openGame(page, 'drift-garden');
  await press(page, 'Space');
  const driftMoves = () =>
    page.evaluate(async () => {
      const L = await import('/src/games/drift-garden/logic.ts');
      return L.solve(L.cloneBoard(window.__driftState().board)).moves;
    });
  const KEY = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' };
  for (const m of await driftMoves()) {
    await press(page, KEY[m]);
    await page.waitForTimeout(420);
  }
  await page.waitForTimeout(2000);
  {
    const moves = await driftMoves();
    for (const m of moves.slice(0, Math.max(1, moves.length - 2))) {
      await press(page, KEY[m]);
      await page.waitForTimeout(420);
    }
  }
  await page.waitForTimeout(500);
  shots['drift-garden'] = await page.locator('canvas').screenshot();

  // Brain & maths games tap buttons drawn on the canvas, in logical coordinates.
  const tapLogical = async (lx, ly, lw, lh) => {
    const b = await page.locator('canvas').boundingBox();
    await page.touchscreen.tap(b.x + (lx / lw) * b.width, b.y + (ly / lh) * b.height);
    await page.waitForTimeout(90);
  };

  // Number Forge: the first step of the recipe forged, the second one half-picked.
  await openGame(page, 'number-forge');
  await press(page, 'Space');
  {
    const OPS = ['+', '−', '×', '÷'];
    const forge = () => page.evaluate(() => window.__forge().round);
    const tile = (i) => [30 + (i % 3) * 118 + 52, 206 + Math.floor(i / 3) * 86 + 36];
    const { puzzle } = await forge();
    const [s0, s1] = puzzle.solution;
    let tiles = (await forge()).tiles;
    const i = tiles.indexOf(s0.a);
    await tapLogical(...tile(i), 400, 640);
    await tapLogical(68 + OPS.indexOf(s0.op) * 88, 422, 400, 640);
    await tapLogical(...tile(tiles.findIndex((v, n) => v === s0.b && n !== i)), 400, 640);
    if (s1) {
      tiles = (await forge()).tiles;
      await tapLogical(...tile(tiles.indexOf(s1.a)), 400, 640);
      await tapLogical(68 + OPS.indexOf(s1.op) * 88, 422, 400, 640);
    }
  }
  await page.waitForTimeout(400);
  shots['number-forge'] = await page.locator('canvas').screenshot();

  // Pattern Sense: answer until a shape grid comes up.
  await openGame(page, 'pattern-sense');
  await press(page, 'Space');
  for (let k = 0; k < 15; k++) {
    const { q } = await page.evaluate(() => window.__pattern());
    if (q.kind === 'grid' && k >= 2) break;
    await press(page, String(q.answer + 1));
    await page.waitForTimeout(200);
    await press(page, 'Space');
    await page.waitForTimeout(200);
  }
  await page.waitForTimeout(300);
  shots['pattern-sense'] = await page.locator('canvas').screenshot();

  // Quick Sums: a streak going, mixed mode.
  await openGame(page, 'quick-sums');
  await press(page, 'Space');
  for (let k = 0; k < 7; k++) {
    const { q } = await page.evaluate(() => window.__sums());
    for (const ch of String(q.answer)) await press(page, ch);
    await page.waitForTimeout(300);
  }
  shots['quick-sums'] = await page.locator('canvas').screenshot();

  // Balance Bench: every weight but the last worked out.
  await openGame(page, 'balance-bench');
  await press(page, 'Space');
  {
    const { puzzle } = await page.evaluate(() => window.__balance());
    for (const w of puzzle.weights.slice(0, -1)) await press(page, String(w));
  }
  await page.waitForTimeout(300);
  shots['balance-bench'] = await page.locator('canvas').screenshot();

  // Clock Wise: a question answered, with the working shown.
  await openGame(page, 'clock-wise');
  await press(page, 'Space');
  {
    const { q } = await page.evaluate(() => window.__clock());
    await press(page, String(((q.answer + 1) % 4) + 1));
  }
  await page.waitForTimeout(300);
  shots['clock-wise'] = await page.locator('canvas').screenshot();

  // Spare Change: change counted out, before giving it.
  await openGame(page, 'spare-change');
  await press(page, 'Space');
  {
    const { sale, coins } = await page.evaluate(() => window.__change());
    let left = sale.paid - sale.price;
    for (const c of [...coins].sort((a, b) => b - a)) {
      while (left >= c) {
        await press(page, String(coins.indexOf(c) + 1));
        left -= c;
      }
    }
  }
  await page.waitForTimeout(300);
  shots['spare-change'] = await page.locator('canvas').screenshot();

  // Echo Grid: mid-way through playing a path back.
  await openGame(page, 'echo-grid');
  await press(page, 'Space');
  for (let k = 0; k < 80; k++) {
    const st = await page.evaluate(() => window.__echo());
    if (st.phase === 'show' && k > 4) break;
    await page.waitForTimeout(100);
  }
  await page.waitForTimeout(250);
  shots['echo-grid'] = await page.locator('canvas').screenshot();

  // Omi: our turn, part-way into a trick.
  await openGame(page, 'omi');
  await press(page, 'Space');
  for (let k = 0; k < 200; k++) {
    const st = await page.evaluate(() => window.__omi());
    const h = st.m.hand;
    if (st.phase === 'play' && h.turn === 0 && h.trick.length >= 2) break;
    if (st.phase === 'trump' && h.caller === 0) await press(page, 'Space');
    else if (st.phase === 'play' && h.turn === 0) await press(page, 'Space');
    await page.waitForTimeout(150);
  }
  await page.waitForTimeout(300);
  shots.omi = await page.locator('canvas').screenshot();

  // 304: our turn in the middle of a trick (pass in the bidding).
  await openGame(page, '304');
  await press(page, 'Space');
  for (let k = 0; k < 400; k++) {
    const st = await page.evaluate(() => window.__304());
    const h = st.m.hand;
    if (st.phase === 'play' && h.turn === 0 && h.trick.length >= 2) break;
    if (st.phase === 'bid' && h.turn === 0) await press(page, 'ArrowDown');
    else if (['play', 'indicator', 'notice', 'hand'].includes(st.phase)) await press(page, 'Space');
    await page.waitForTimeout(120);
  }
  await page.waitForTimeout(300);
  shots['304'] = await page.locator('canvas').screenshot();

  // Daily Five: two guesses in, the third being typed.
  await openGame(page, 'daily-five');
  await press(page, 'Space');
  await page.waitForFunction(() => window.__fiveState?.().answer);
  for (const w of ['crane', 'sloth']) {
    await page.keyboard.type(w);
    await press(page, 'Enter');
    await page.waitForTimeout(1500);
  }
  await page.keyboard.type('pi');
  await page.waitForTimeout(200);
  shots['daily-five'] = await page.locator('canvas').screenshot();

  // Letter Ladder: two hints up the first ladder.
  await openGame(page, 'letter-ladder');
  await press(page, 'Space');
  await page.waitForFunction(() => window.__ladderState?.());
  await press(page, '1');
  await page.waitForTimeout(1400);
  shots['letter-ladder'] = await page.locator('canvas').screenshot();

  // Anagram Rush: a handful of words found, one being spelled.
  await openGame(page, 'anagram-rush');
  await press(page, 'Space');
  await page.waitForFunction(() => window.__rushState?.());
  const rush = await page.evaluate(() => window.__rushState().possible.filter((w) => w.length < 6));
  for (const w of [...rush.filter((w) => w.length === 5).slice(0, 3), ...rush.filter((w) => w.length === 4).slice(0, 4), ...rush.filter((w) => w.length === 3).slice(0, 4)]) {
    await page.keyboard.type(w.toLowerCase());
    await press(page, 'Enter');
  }
  await page.waitForTimeout(1200);
  await page.keyboard.type(rush.find((w) => w.length === 4).slice(0, 3).toLowerCase());
  await page.waitForTimeout(200);
  shots['anagram-rush'] = await page.locator('canvas').screenshot();

  // Word Fit: a few words placed and the next space chosen.
  await openGame(page, 'word-fit');
  await press(page, 'Space');
  await page.waitForFunction(() => window.__fitState?.());
  await page.evaluate(() => {
    const s = window.__fitState();
    let n = 0;
    s.layout.slots.forEach((slot, i) => {
      if (s.placed[i] !== -1 || n >= 3) return;
      const w = s.words.findIndex((x, k) => x === slot.word && !s.placed.includes(k));
      s.placed[i] = w;
      n++;
    });
  });
  await page.mouse.click(10, 10);
  await page.waitForTimeout(300);
  shots['word-fit'] = await page.locator('canvas').screenshot();

  // Block Drop: a few pieces down.
  await openGame(page, 'block-drop');
  await press(page, 'Space');
  for (const keys of [['ArrowLeft', 'ArrowLeft', 'ArrowLeft'], ['ArrowRight', 'ArrowRight', 'ArrowRight'], ['ArrowUp'], ['ArrowLeft'], []]) {
    for (const k of keys) await press(page, k);
    await press(page, 'Space');
    await page.waitForTimeout(250);
  }
  await page.waitForTimeout(500);
  shots['block-drop'] = await page.locator('canvas').screenshot();

  // Board games: click squares in game coordinates (canvas is W wide).
  const clickAt = async (w, x, y) => {
    const box = await page.locator('canvas').boundingBox();
    const k = box.width / w;
    await page.mouse.click(box.x + x * k, box.y + y * k);
    await page.waitForTimeout(120);
  };

  // Four in a Row: a few drops against the computer.
  await openGame(page, 'four-row');
  await press(page, 'Space');
  for (const c of [3, 3, 2, 4]) {
    await clickAt(360, 12 + c * 48 + 24, 200);
    await page.waitForTimeout(1400);
  }
  shots['four-row'] = await page.locator('canvas').screenshot();

  // Reversi: play the first legal square found, four times.
  await openGame(page, 'reversi');
  await press(page, 'Space');
  for (let turn = 0; turn < 4; turn++) {
    const before = await page.evaluate(() => JSON.stringify(window.__reversi()));
    let moved = false;
    for (let i = 0; i < 64 && !moved; i++) {
      await clickAt(360, 12 + (i % 8) * 42 + 21, 76 + Math.floor(i / 8) * 42 + 21);
      moved = (await page.evaluate(() => JSON.stringify(window.__reversi()))) !== before;
    }
    await page.waitForTimeout(1600);
  }
  shots.reversi = await page.locator('canvas').screenshot();

  // Checkers: three opening moves.
  await openGame(page, 'checkers');
  await press(page, 'Space');
  for (const [[r0, c0], [r1, c1]] of [[[5, 2], [4, 3]], [[5, 4], [4, 5]], [[6, 1], [5, 2]]]) {
    await clickAt(360, 12 + c0 * 42 + 21, 76 + r0 * 42 + 21);
    await clickAt(360, 12 + c1 * 42 + 21, 76 + r1 * 42 + 21);
    await page.waitForTimeout(1300);
  }
  shots.checkers = await page.locator('canvas').screenshot();

  // Chess: an opening, then select a piece to show its moves.
  await openGame(page, 'chess');
  await press(page, 'Space');
  const sq = (s) => [12 + 'abcdefgh'.indexOf(s[0]) * 42 + 21, 80 + (8 - Number(s[1])) * 42 + 21];
  for (const [a, z] of [['e2', 'e4'], ['g1', 'f3'], ['f1', 'c4']]) {
    await clickAt(360, ...sq(a));
    await clickAt(360, ...sq(z));
    await page.waitForTimeout(1500);
  }
  await clickAt(360, ...sq('d2'));
  shots.chess = await page.locator('canvas').screenshot();

  // Backgammon: play two of our turns using the legal steps the game offers.
  await openGame(page, 'backgammon');
  await press(page, 'Space');
  const colX = (col) => 12 + col * 26 + 13 + (col >= 6 ? 24 : 0);
  const pointXY = (a) => (a === 25 ? [180, 186] : a === 0 ? [258, 436] : a <= 12 ? [colX(12 - a), 386] : [colX(a - 13), 116]);
  let rolls = 0;
  for (let i = 0; i < 120 && rolls < 3; i++) {
    const s = await page.evaluate(() => {
      const d = window.__backgammon();
      return { phase: d.phase, turn: d.st.turn, steps: d.steps };
    });
    if (s.phase === 'roll') {
      if (rolls === 2) break;
      await clickAt(360, 308, 485);
      rolls++;
      await page.waitForTimeout(700);
    } else if (s.phase === 'move' && s.turn === 0 && s.steps.length) {
      const m = s.steps[0];
      if (m.from !== 25) await clickAt(360, ...pointXY(m.from));
      await clickAt(360, ...pointXY(m.to));
      await page.waitForTimeout(350);
    } else if (s.phase === 'move' && s.turn === 0) {
      await clickAt(360, 308, 485);
      await page.waitForTimeout(300);
    } else await page.waitForTimeout(300);
  }
  await clickAt(360, 308, 485);
  await page.waitForTimeout(900);
  shots.backgammon = await page.locator('canvas').screenshot();

  // Dominoes: play tiles with the keyboard until the line has grown.
  await openGame(page, 'dominoes');
  await press(page, 'Space');
  await page.waitForTimeout(400);
  for (let i = 0; i < 80; i++) {
    const s = await page.evaluate(() => {
      const d = window.__dominoes();
      return { turn: d.r.turn, line: d.r.line.length, phase: d.phase };
    });
    if (s.line >= 8 || s.phase !== 'play') break;
    if (s.turn === 0) {
      await press(page, 'ArrowRight');
      await press(page, 'Space');
      await page.waitForTimeout(120);
      await press(page, 'Digit1');
    }
    await page.waitForTimeout(300);
  }
  await page.waitForTimeout(1500);
  shots.dominoes = await page.locator('canvas').screenshot();

  // Ultimate Tic-Tac-Toe: a few moves in the first open cells.
  await openGame(page, 'ultimate-ttt');
  await press(page, 'Space');
  for (let turn = 0; turn < 7; turn++) {
    const m = await page.evaluate(() => {
      const b = window.__uttt();
      for (let s = 0; s < 9; s++) {
        if (b.small[s] || (b.forced >= 0 && b.forced !== s)) continue;
        for (const c of [4, 0, 8, 2, 6, 1, 3, 5, 7]) if (!b.cells[s * 9 + c]) return s * 9 + c;
      }
      return -1;
    });
    const sb = Math.floor(m / 9);
    const c = m % 9;
    const r = Math.floor(sb / 3) * 3 + Math.floor(c / 3);
    const cc = (sb % 3) * 3 + (c % 3);
    await clickAt(360, 9 + cc * 36 + Math.floor(cc / 3) * 6 + 18, 74 + r * 36 + Math.floor(r / 3) * 6 + 18);
    await page.waitForTimeout(1100);
  }
  shots['ultimate-ttt'] = await page.locator('canvas').screenshot();

  // Dots & Boxes: draw safe-looking lines until a few boxes are claimed.
  await openGame(page, 'dots-boxes');
  await press(page, 'Space');
  const lineMid = (l) => {
    if (l < 30) return [40 + (l % 5) * 56 + 28, 92 + Math.floor(l / 5) * 56];
    const q = l - 30;
    return [40 + (q % 6) * 56, 92 + Math.floor(q / 6) * 56 + 28];
  };
  for (let i = 0; i < 40; i++) {
    const s = await page.evaluate(() => {
      const d = window.__dots();
      return { turn: d.turn, lines: d.lines, boxes: d.boxes.filter(Boolean).length };
    });
    if (s.boxes >= 5) break;
    if (s.turn !== 1) {
      await page.waitForTimeout(400);
      continue;
    }
    const open = s.lines.map((v, k) => (v ? -1 : k)).filter((k) => k >= 0);
    await clickAt(360, ...lineMid(open[(i * 7) % open.length]));
    await page.waitForTimeout(350);
  }
  await page.waitForTimeout(800);
  shots['dots-boxes'] = await page.locator('canvas').screenshot();

  // Air Hockey: let the computer attack while we hold the mallet near goal.
  await openGame(page, 'air-hockey');
  await press(page, 'Space');
  for (let i = 0; i < 60; i++) {
    const px = await page.evaluate(() => window.__hockey().puck.x);
    await page.mouse.move(...(await (async () => {
      const box = await page.locator('canvas').boundingBox();
      const k = box.width / 360;
      return [box.x + px * k, box.y + 520 * k];
    })()));
    await page.waitForTimeout(50);
  }
  shots['air-hockey'] = await page.locator('canvas').screenshot();

  // Logic puzzles: part-solved boards, read from the dev-only hooks.
  await openGame(page, 'nonogram');
  await press(page, 'Space');
  {
    const { p } = await page.evaluate(() => window.__nonogram());
    const n = p.n;
    for (let r = 0; r < Math.ceil(n * 0.6); r++) {
      for (let c = 0; c < n; c++) {
        if (p.solution[r * n + c]) await press(page, 'Digit1');
        await press(page, 'ArrowRight');
      }
      await press(page, 'ArrowDown');
    }
  }
  await page.waitForTimeout(300);
  shots['nonogram'] = await page.locator('canvas').screenshot();

  await openGame(page, 'kakuro');
  await press(page, 'Space');
  {
    const { p } = await page.evaluate(() => window.__kakuro());
    const cell = Math.min(48, Math.floor(344 / p.n));
    const gx = Math.round((360 - p.n * cell) / 2);
    const open = p.white.flatMap((w, i) => (w && !p.givens[i] ? [i] : []));
    const at = (i) => [gx + (i % p.n) * cell + cell / 2, 50 + Math.floor(i / p.n) * cell + cell / 2];
    for (const i of open.slice(0, Math.floor(open.length * 0.6))) {
      await clickAt(360, ...at(i));
      await press(page, `Digit${p.solution[i]}`);
    }
    await clickAt(360, ...at(open[Math.floor(open.length * 0.6)]));
  }
  await page.waitForTimeout(300);
  shots['kakuro'] = await page.locator('canvas').screenshot();

  await openGame(page, 'bridges');
  await press(page, 'Space');
  {
    const { p, cell, gx } = await page.evaluate(() => window.__bridges());
    const xy = (i) => [gx + p.islands[i].c * cell + cell / 2, 56 + p.islands[i].r * cell + cell / 2];
    const want = p.edges.map((e, k) => [e, p.solution[k]]).filter(([, v]) => v);
    for (const [e, v] of want.slice(0, Math.ceil(want.length * 0.6))) {
      const [ax, ay] = xy(e.a);
      const [bx, by] = xy(e.b);
      for (let t = 0; t < v; t++) await clickAt(360, (ax + bx) / 2, (ay + by) / 2);
    }
  }
  await page.waitForTimeout(300);
  shots['bridges'] = await page.locator('canvas').screenshot();

  await openGame(page, 'waterworks');
  await press(page, 'Space');
  {
    const { b, tiles } = await page.evaluate(() => window.__waterworks());
    const n = b.n;
    const sr = Math.floor(b.source / n);
    const sc = b.source % n;
    const near = tiles.map((_, i) => i).sort((x, y) => Math.abs(Math.floor(x / n) - sr) + Math.abs((x % n) - sc) - (Math.abs(Math.floor(y / n) - sr) + Math.abs((y % n) - sc)));
    const rot = (m) => ((m << 1) | (m >> 3)) & 15;
    const s = 328 / n;
    for (const i of near.slice(0, Math.floor(n * n * 0.6))) {
      let m = tiles[i];
      while (m !== b.solution[i]) {
        await clickAt(360, 16 + (i % n) * s + s / 2, 66 + Math.floor(i / n) * s + s / 2);
        m = rot(m);
      }
    }
  }
  await page.waitForTimeout(500);
  shots['waterworks'] = await page.locator('canvas').screenshot();

  // Kids: a half-found memory board, two differences, a part-painted picture, a counting round.
  await openGame(page, 'memory-match');
  await press(page, 'Space');
  {
    const deck = await page.evaluate(() => window.__memory().deck);
    const cols = 4;
    const cw = Math.floor((360 - 24 - 30) / cols);
    const ch = Math.floor((560 - 52 - 16 - 30) / 4);
    const w = Math.min(cw, Math.round(ch * 0.82));
    const x0 = (360 - (cols * w + 30)) / 2;
    const at = (i) => [x0 + (i % cols) * (w + 10) + w / 2, 52 + Math.floor(i / cols) * (ch + 10) + ch / 2];
    const seen = new Set();
    for (let i = 0; i < deck.length && seen.size < 8; i++) {
      if (seen.has(i)) continue;
      const j = deck.findIndex((d, k) => k !== i && d === deck[i]);
      await clickAt(360, ...at(i));
      await clickAt(360, ...at(j));
      seen.add(i).add(j);
      await page.waitForTimeout(200);
    }
    const open = deck.findIndex((_, i) => !seen.has(i));
    await clickAt(360, ...at(open));
  }
  await page.waitForTimeout(600);
  shots['memory-match'] = await page.locator('canvas').screenshot();

  await openGame(page, 'spot-difference');
  await press(page, 'Space');
  {
    const p = await page.evaluate(() => window.__spot().p);
    const PH = Math.round(336 * 0.68);
    for (const d of p.diffs.slice(0, 2)) {
      const it = p.a[d.index];
      await clickAt(360, 12 + it.x * 336, 40 + PH + 14 + it.y * PH);
    }
  }
  await page.waitForTimeout(500);
  shots['spot-difference'] = await page.locator('canvas').screenshot();

  await openGame(page, 'colour-number');
  await press(page, 'Space');
  {
    const { d, target } = await page.evaluate(() => window.__colour());
    const n = d.rows.length;
    const cs = Math.floor(336 / n);
    const gx = Math.round((360 - cs * n) / 2);
    for (let num = 1; num <= Math.min(2, d.palette.length); num++) {
      await press(page, `Digit${num}`);
      const cells = target.map((t, i) => (t === num ? i : -1)).filter((i) => i >= 0);
      for (const i of cells.slice(0, num === 1 ? cells.length : Math.ceil(cells.length * 0.6))) await clickAt(360, gx + (i % n) * cs + cs / 2, 46 + Math.floor(i / n) * cs + cs / 2);
    }
  }
  await page.waitForTimeout(300);
  shots['colour-number'] = await page.locator('canvas').screenshot();

  await openGame(page, 'count-up');
  await press(page, 'Space');
  await page.waitForTimeout(1200);
  shots['count-up'] = await page.locator('canvas').screenshot();

  // Cards: a few moves into Spider and FreeCell, a trick of Hearts, Crazy Eights and a Blackjack hand.
  await openGame(page, 'spider');
  await press(page, 'Space');
  await press(page, 'Space');
  for (let c = 0; c < 10; c++) {
    await press(page, 'Space');
    await press(page, 'ArrowRight');
  }
  await page.waitForTimeout(600);
  shots['spider'] = await page.locator('canvas').screenshot();

  await openGame(page, 'freecell');
  await press(page, 'Space');
  await press(page, 'Space');
  for (let c = 0; c < 12; c++) {
    await press(page, 'Space');
    await press(page, 'ArrowRight');
  }
  await page.waitForTimeout(800);
  shots['freecell'] = await page.locator('canvas').screenshot();

  await openGame(page, 'hearts');
  await press(page, 'Space');
  await press(page, 'Space');
  for (let k = 0; k < 3; k++) {
    await press(page, 'Space');
    await press(page, 'ArrowRight');
  }
  await press(page, 'ArrowUp');
  await page.waitForFunction(() => window.__hearts().st.trick.length >= 2 || (window.__hearts().turn === 0 && window.__hearts().st.trick.length > 0), null, { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(800);
  shots['hearts'] = await page.locator('canvas').screenshot();

  await openGame(page, 'crazy-eights');
  await press(page, 'Space');
  await page.waitForTimeout(2500);
  shots['crazy-eights'] = await page.locator('canvas').screenshot();

  await openGame(page, 'blackjack');
  await press(page, 'Space');
  await clickAt(360, 360 - 164 + 70, 564);
  await page.waitForTimeout(900);
  shots['blackjack'] = await page.locator('canvas').screenshot();
  await page.context().close();
}

const dataUrl = (buf) => `data:image/png;base64,${buf.toString('base64')}`;
const favicon = `data:image/svg+xml;base64,${readFileSync('public/favicon.svg').toString('base64')}`;
// Link previews show a selection; the README grid shows every game.
// The first (landscape) game spans two tiles.
const order = ['lumo-leap', 'solitaire', 'lumen-ward', 'mahjong', 'ember-front'];
// The README grid shows every game in the catalogue, in its order, named as in the app.
let gridOrder = [];
const titles = {};

// ---------------------------------------------------------------- 1b. every other game
{
  const { page } = await newPhone(1);
  await page.goto(URL);
  const list = await page.evaluate(async () => {
    const R = await import('/src/registry/index.tsx');
    return R.games.map((g) => ({ id: g.id, title: g.title }));
  });
  gridOrder = list.map((g) => g.id);
  for (const g of list) titles[g.id] = g.title;
  // Games that open on a menu of levels or modes: presses of Space that lead into play.
  // Games on the shared campaign kit: open the first level, then close the rules.
  const CAMPAIGNS = `
    archipelago convoy deep-signal dice-legion fever-map firebreak five-scrolls floodgate
    frostline gavel gridkeeper kings-flight majority moonbase-nine nine-stones shadow-network
    siegecraft silk-roads stonewall sunhollow
  `.trim().split(/\s+/);
  // Where to tap in those games (on their 360×640 board) so the picture shows one under way.
  const TAPS = {
    stonewall: [[180, 315], [180, 525], [212, 216], [212, 216]],
    'kings-flight': [[180, 210], [130, 210]],
    'nine-stones': [[180, 262], [112, 194], [248, 330], [180, 194], [112, 330]],
    sunhollow: [[110, 147], [100, 525], [110, 390], [100, 525], [290, 525], [110, 147], [100, 525], [290, 525], [157, 147], [100, 525], [290, 525]],
  };
  Object.assign(TAPS, {
    'dice-legion': [[265, 581]],
    frostline: [[180, 437]],
    'deep-signal': [[94, 527], [94, 527], [94, 527]],
    archipelago: [[43, 491], [180, 597], [180, 597]],
    'shadow-network': [[180, 411], [180, 660]],
    convoy: [[290, 594]],
    'five-scrolls': [[38, 364], [90, 260]],
    gavel: [[93, 526], [180, 660], [180, 660], [180, 660]],
    majority: [[93, 442], [51, 514], [180, 597], [240, 125], [93, 442]],
    'moonbase-nine': [[68, 146], [180, 597], [78, 452], [180, 258], [180, 597], [222, 452]],
    'silk-roads': [[267, 586], [180, 660], [180, 660], [90, 460]],
    firebreak: [[104, 115], [142, 115], [250, 572]],
    floodgate: [[225, 214], [180, 600], [180, 600]],
    'fever-map': [[93, 528], [267, 584], [93, 584]],
    gridkeeper: [[323, 277], [323, 277], [180, 600]],
    siegecraft: [[320, 345], [139, 530], [280, 596], [52, 530], [280, 596], [280, 596]],
  });
  const PAST_MENU = Object.fromEntries([
    ...CAMPAIGNS.map((id) => [id, 2]),
    ...`
      afterself alibi ballpark beetle-code belfry blockwright bubble-bonds bun-bakery cagework cloudchamber creasewise cubefold
      fair-shares field-day firefly-watch frog-hop gridlock guest-list inkworks kiteline last-stone lightkeeper
      lily-shove lockflight longbow loomwork lucky-wells measure-up mirror-garden murmur nightglass number-sorters
      pong ridgecall rulesmith shadowplay skyline slicewise spanwright starsling stormhold sum-bridge switchback
      reefkeeper treasure-steps triad two-faces unravel waggle zoo-charts
    `.trim().split(/\s+/).map((id) => [id, 1]),
    ...`
      banner-tactics baseline clock-wise count-up ferryman order-up pizza-parts sixfold spare-change spot-difference
      stackyard strikelane thornveil unbroken vaultbreaker waterworks
    `.trim().split(/\s+/).map((id) => [id, 2]),
    ...'memory-match nonogram tumbledie wildbond'.split(' ').map((id) => [id, 3]),
    ['mines', 4],
  ]);
  const unknown = [...only, ...Object.keys(PAST_MENU)].filter((id) => !gridOrder.includes(id));
  if (unknown.length) throw new Error(`No such game: ${unknown.join(', ')}`);
  for (const { id } of list) {
    if (only.length ? !only.includes(id) : shots[id] && !PAST_MENU[id] && id !== 'snake') continue;
    await openGame(page, id);
    await page.getByRole('button', { name: 'Start', exact: true }).click();
    await page.waitForTimeout(1000);
    for (let k = 0; k < (PAST_MENU[id] ?? 0); k++) {
      await press(page, 'Space');
      await page.waitForTimeout(1000);
    }
    if (id === 'snake') {
      // Pick Classic, then turn before the wall.
      await press(page, 'Space');
      for (const key of ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowRight']) {
        await page.waitForTimeout(250);
        await press(page, key);
      }
    }
    if (id === 'beetle-code') {
      // Show a program, not an empty page.
      for (const key of ['1', '1', '1', '2', '1']) await press(page, key);
    }
    if (TAPS[id]) {
      const box = await page.locator('canvas').boundingBox();
      for (const [x, y] of TAPS[id]) {
        await page.mouse.click(box.x + (x / 360) * box.width, box.y + (y / 640) * box.height);
        await page.waitForTimeout(1100);
      }
      await page.waitForTimeout(2500);
    }
    if (id === 'reefkeeper') {
      // The first reef, a week in, with grazers and new coral.
      const box = await page.locator('canvas').boundingBox();
      const tap = async (x, y) => {
        await page.mouse.click(box.x + (x / 360) * box.width, box.y + (y / 640) * box.height);
        await page.waitForTimeout(120);
      };
      for (const [x, y] of [[300, 540], [50, 400], [300, 540], [300, 540], [320, 606], [190, 606]]) await tap(x, y);
      await page.waitForTimeout(4000);
      await tap(300, 540);
      await tap(300, 540);
    }
    if (id === 'tandem') {
      // Level 1, part way across.
      await press(page, 'Space');
      await page.waitForTimeout(300);
      for (const key of ['d', 'ArrowRight']) await page.keyboard.down(key);
      await page.waitForTimeout(330);
      for (const key of ['d', 'ArrowRight']) await page.keyboard.up(key);
      await page.waitForTimeout(7500);
    }
    if (id === 'chimewright') {
      // The studio's starting tune, with a marble on its way down.
      const box = await page.locator('canvas').boundingBox();
      const tap = (x, y) => page.mouse.click(box.x + (x / 360) * box.width, box.y + (y / 640) * box.height);
      await tap(180, 592);
      await page.waitForTimeout(300);
      await tap(300, 618);
      await page.waitForTimeout(1300);
    }
    if (id === 'sandfall') {
      // The first level of the last world: lava burning through a wooden door.
      const box = await page.locator('canvas').boundingBox();
      const at = (x, y) => [box.x + (x / 360) * box.width, box.y + (y / 640) * box.height];
      const dig = async (x0, y0, x1, y1) => {
        await page.mouse.move(...at(x0 * 4 + 2, y0 * 4 + 46));
        await page.mouse.down();
        await page.mouse.move(...at(x1 * 4 + 2, y1 * 4 + 46), { steps: 12 });
        await page.mouse.up();
      };
      await page.mouse.click(...at(30, 482));
      await page.waitForTimeout(300);
      await dig(45, 65, 45, 100);
      await dig(14, 21, 24, 84);
      await dig(68, 19, 46, 58);
      await page.waitForTimeout(6500);
      await dig(45, 21, 45, 50);
    }
    await page.waitForTimeout(300);
    shots[id] = await page.locator('canvas').screenshot();
  }
  await page.context().close();
}

// ---------------------------------------------------------------- 1c. images for each game's page
{
  mkdirSync('public/shots', { recursive: true });
  mkdirSync('public/og', { recursive: true });
  const jpeg = { type: 'jpeg', quality: 80 };
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  const esc = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const written = gridOrder.filter((id) => !only.length || only.includes(id));
  for (const id of written) {
    const src = dataUrl(shots[id]);
    await page.setContent(`<body style="margin:0;background:#0b1530"><img id="shot" src="${src}" style="display:block;max-width:480px;max-height:560px"></body>`);
    await page.locator('#shot').screenshot({ ...jpeg, path: `public/shots/${id}.jpg` });
    // Only names, no sentences, so one image serves every language.
    const size = titles[id].length > 14 ? 60 : 76;
    await page.setContent(`<body style="margin:0;width:1200px;height:630px;overflow:hidden;display:flex;align-items:center;
      background:radial-gradient(900px 500px at 15% 0%,rgba(45,212,191,.18),transparent),#0b1530;color:#e6edf7;font-family:ui-monospace,Menlo,Consolas,monospace">
      <div style="flex:1;padding-left:70px">
        <div style="font-weight:700;font-size:${size}px;line-height:1.12;letter-spacing:-2px">${esc(titles[id])}</div>
        <div style="display:flex;align-items:center;gap:16px;margin-top:44px;font-size:34px;font-weight:700"><img src="${favicon}" width="60" height="60">PocketArcade</div>
        <div style="margin-top:16px;font-size:26px;color:#2dd4bf">pocketarcade.link</div>
      </div>
      <div style="flex:0 0 600px;height:630px;display:flex;align-items:center;justify-content:center">
        <img src="${src}" style="max-width:540px;max-height:560px;border-radius:16px;border:2px solid #2a3f73;box-shadow:0 10px 40px rgba(0,0,0,.5)"></div></body>`);
    await page.screenshot({ ...jpeg, path: `public/og/${id}.jpg` });
  }
  await page.close();
  console.log(`Page images written for ${written.length} games`);
}
if (pagesOnly) {
  await browser.close();
  await server.close();
  process.exit(0);
}

// ---------------------------------------------------------------- 2. preview images
function previewHtml(w, h) {
  const tiles = order
    .map(
      (id, i) =>
        `<img src="${dataUrl(shots[id])}" style="grid-area:t${i};width:100%;height:100%;min-height:0;object-fit:${i === 0 ? 'cover' : 'contain'};background:#070e22;border-radius:14px;border:2px solid #2a3f73;box-shadow:0 10px 30px rgba(0,0,0,.45)">`,
    )
    .join('');
  return `<!doctype html><html><body style="margin:0;width:${w}px;height:${h}px;overflow:hidden;
    background:radial-gradient(900px 500px at 15% 0%,rgba(45,212,191,.18),transparent),radial-gradient(700px 500px at 100% 100%,rgba(251,191,36,.12),transparent),#0b1530;
    font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:#e6edf7;display:flex;align-items:center">
    <div style="flex:0 0 46%;padding-left:${Math.round(w * 0.055)}px;box-sizing:border-box">
      <div style="display:flex;align-items:center;gap:18px"><img src="${favicon}" width="76" height="76">
        <span style="font:700 52px ui-monospace,Menlo,Consolas,monospace;letter-spacing:-1px">PocketArcade</span></div>
      <div style="font:700 44px ui-monospace,Menlo,Consolas,monospace;margin:34px 0 18px;line-height:1.15">Tiny games.<br>Play anywhere.</div>
      <div style="font-size:24px;color:#9fb0d0;line-height:1.5">Free &amp; open source · Works offline<br>No account · No ads · No tracking</div>
      <div style="margin-top:30px;display:inline-block;padding:12px 22px;border-radius:12px;background:#2dd4bf;color:#062a26;font-weight:700;font-size:24px">▶ Play in your browser</div>
    </div>
    <div style="flex:1;height:${Math.round(h * 0.84)}px;margin-right:${Math.round(w * 0.045)}px;display:grid;gap:14px;
      grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(2,1fr);grid-template-areas:'t0 t0 t1' 't2 t3 t4'">${tiles}</div>
  </body></html>`;
}

async function renderHtml(html, w, h, path) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.setContent(html);
  await page.waitForTimeout(200);
  await page.screenshot({ path });
  await page.close();
}

await renderHtml(previewHtml(1200, 630), 1200, 630, 'public/og-image.png');
await renderHtml(previewHtml(1280, 640), 1280, 640, 'docs/media/social-preview.png');

// ---------------------------------------------------------------- 3. games grid
{
  const cards = gridOrder
    .map(
      (id) => `<figure style="margin:0;box-sizing:border-box;width:calc((100% - 60px) / 6);background:#16264d;border:1px solid #2a3f73;border-radius:12px;overflow:hidden">
        <div style="height:220px;background:#070e22;display:flex;align-items:center;justify-content:center">
          <img src="${dataUrl(shots[id])}" style="max-width:100%;max-height:100%"></div>
        <figcaption style="padding:8px 10px;font:700 14px ui-monospace,Menlo,Consolas,monospace;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${titles[id]}</figcaption></figure>`,
    )
    .join('');
  await renderHtml(
    `<!doctype html><html><body style="margin:0;padding:24px;background:#0b1530;color:#e6edf7;font-family:system-ui">
      <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:12px">${cards}</div></body></html>`,
    1200,
    Math.ceil(gridOrder.length / 6) * 268 + 40,
    'docs/media/games.png',
  );
}

// ---------------------------------------------------------------- 4. demo GIF
{
  const { page } = await newPhone(1, { width: 360, height: 640 });
  const frames = [];
  const grab = async (delay) => {
    const png = await page.screenshot();
    frames.push({ ...decodePng(png), delay });
  };
  const record = async (ms, fps = 12) => {
    const end = Date.now() + ms;
    let last = Date.now();
    while (Date.now() < end) {
      const png = await page.screenshot();
      const now = Date.now();
      frames.push({ ...decodePng(png), delay: Math.max(40, now - last) });
      last = now;
      const wait = 1000 / fps - (Date.now() - now);
      if (wait > 0) await page.waitForTimeout(wait);
    }
  };

  // Home screen
  await page.goto(URL);
  await page.waitForTimeout(400);
  await grab(1400);

  // Prism: solve today's first puzzle
  await openGame(page, 'prism');
  await grab(600);
  await press(page, 'Space');
  const plan = await planPrism(page, 0);
  await record(250, 8);
  for (const i of plan.flips) {
    await tapCell(page, plan.size, i);
    await record(500, 10);
  }
  await record(900, 10);

  // Back to the arcade
  await page.goto(URL);
  await page.waitForTimeout(300);
  await grab(1500);

  writeGif('docs/media/demo.gif', frames);
  console.log(`demo.gif: ${frames.length} frames`);
  await page.context().close();
}

await browser.close();
await server.close();
console.log('Media written: public/og-image.png, docs/media/{social-preview.png,games.png,demo.gif}');
