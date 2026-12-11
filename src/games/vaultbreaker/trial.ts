import type { IqSpec, Trial, TrialEnv, Verdict } from '../shared/iq/engine';
import { W, type Ui } from '../shared/iq/ui';
import { pickStrings } from '../shared/i18n';
import { allCodes, bandFor, clue, maxGuesses, narrow, starsFor, type Code, type Guess } from './logic';
import { STRINGS } from './strings';

const GLYPH = ['⬤', '▲', '■', '★', '◆', '✚', '♥'];
const COLOR = ['#38bdf8', '#fb923c', '#a3e635', '#f472b6', '#c4b5fd', '#fde047', '#f87171'];

function make(env: TrialEnv): Trial {
  const S = pickStrings(STRINGS, env.locale);
  const b = bandFor(env.level);
  const max = maxGuesses(b);
  let codes = allCodes(b);
  const secret = codes[Math.floor(env.rng() * codes.length)]!;
  const log: (Guess & { left: number })[] = [];
  const known = new Set<number>();
  let row: (number | null)[] = new Array(b.slots).fill(null);
  let slot = 0;
  let note = '';
  let verdict: Verdict | null = null;

  const nextSlot = () => {
    const i = row.findIndex((v) => v === null);
    if (i >= 0) slot = i;
  };
  const clearRow = () => {
    row = row.map((_, i) => (known.has(i) ? secret[i]! : null));
    nextSlot();
  };
  const put = (s: number) => {
    if (known.has(slot)) nextSlot();
    if (known.has(slot)) return;
    note = '';
    row[slot] = s;
    env.beep(400 + s * 50, 30);
    // Move on to the next empty slot, if any.
    for (let k = 1; k < b.slots; k++) {
      const i = (slot + k) % b.slots;
      if (row[i] === null) {
        slot = i;
        break;
      }
    }
  };
  const tryIt = () => {
    const code = row as Code;
    if (!b.repeats && new Set(code).size < code.length) {
      note = S.once;
      return;
    }
    const g = { code, clue: clue(code, secret) };
    const before = codes.length;
    codes = narrow(codes, g);
    log.push({ ...g, left: codes.length });
    const won = g.clue.exact === b.slots;
    env.beep(won ? 880 : 240, 120);
    if (won) verdict = { stars: starsFor(log.length, true, b.par), why: S.why(before) };
    else if (log.length >= max) {
      verdict = { stars: 0, why: S.lost };
      log[log.length - 1] = { code: secret, clue: { exact: b.slots, near: 0 }, left: 1 };
    } else clearRow();
  };

  const tile = (ui: Ui, x: number, y: number, s: number, v: number | null, hot = false) => {
    ui.box(x, y, s, s, s * 0.22, '#0f0e15', hot ? '#fde047' : 'rgba(255,255,255,0.18)', hot ? 3 : 1.5);
    if (v !== null) ui.text(GLYPH[v]!, x + s / 2, y + s / 2 + 1, s * 0.62, COLOR[v]);
  };
  return {
    render(ui) {
      const { g } = ui;
      ui.text(S.guess(Math.min(max, log.length + 1), b.par), 12, 60, 13, '#e4e4e7', 'left');
      ui.text(note || S.fits(codes.length), W - 12, 60, 13, note ? '#fca5a5' : '#fde047', 'right', undefined, 800);
      const h = Math.min(40, 336 / max);
      const s = h - 6;
      for (let i = 0; i < max; i++) {
        const y = 76 + i * h;
        const e = log[i];
        ui.box(10, y, W - 20, h - 3, 9, e ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.025)');
        ui.text(String(i + 1), 26, y + h / 2 - 1, 11, '#71717a');
        if (!e) continue;
        e.code.forEach((v, k) => tile(ui, 42 + k * (s + 4), y + 1, s, v));
        const x0 = 42 + b.slots * (s + 4) + 18;
        for (let k = 0; k < e.clue.exact + e.clue.near; k++) {
          g.beginPath();
          g.arc(x0 + k * 17, y + h / 2 - 1, 6, 0, Math.PI * 2);
          g.lineWidth = 2;
          g.strokeStyle = k < e.clue.exact ? '#eab308' : '#d4d4d8';
          g.fillStyle = '#eab308';
          if (k < e.clue.exact) g.fill();
          g.stroke();
        }
        if (e.clue.exact + e.clue.near === 0) ui.text('✗', x0, y + h / 2, 13, '#f87171');
        ui.text(String(e.left), W - 20, y + h / 2, 11, '#a1a1aa', 'right');
      }
      const bs = Math.min(54, 250 / b.slots - 8);
      const bx = (W - b.slots * (bs + 8) - 76) / 2;
      row.forEach((v, i) => {
        const x = bx + i * (bs + 8);
        tile(ui, x, 432, bs, v, slot === i);
        if (known.has(i)) ui.text('🔒', x + bs - 8, 440, 9);
        ui.hot(x, 432, bs, bs, () => (slot = i));
      });
      const full = row.every((v) => v !== null);
      ui.btn(bx + b.slots * (bs + 8), 432, 76, bs, S.tryIt, tryIt, { off: !full, fill: full ? '#eab308' : undefined, ink: full ? '#1c1204' : '#fff', size: 16 });
      const pw = (W - 20) / b.symbols;
      for (let v = 0; v < b.symbols; v++) {
        const x = 10 + v * pw;
        ui.box(x + 2, 508, pw - 4, 62, 12, '#2b2836', row.includes(v) ? COLOR[v] : 'rgba(255,255,255,0.15)', 2);
        ui.text(GLYPH[v]!, x + pw / 2, 542, 30, COLOR[v]);
        ui.text(String(v + 1), x + 11, 518, 10, '#a1a1aa');
        ui.hot(x + 2, 508, pw - 4, 62, () => put(v), { key: v + 1 });
      }
    },
    hint() {
      const i = secret.findIndex((_, k) => !known.has(k));
      if (i < 0) return false;
      known.add(i);
      row[i] = secret[i]!;
      nextSlot();
      return true;
    },
    result: () => verdict,
  };
}

export const spec: IqSpec = {
  id: 'vaultbreaker',
  theme: { bg: '#1c1a24', panel: '#37333f', accent: '#eab308', ink: '#f4f4f5' },
  words: (l) => pickStrings(STRINGS, l),
  fresh: true,
  make,
  backdrop(g) {
    // The vault door, faint behind everything.
    g.strokeStyle = 'rgba(161,161,170,0.07)';
    for (const [r, w] of [[210, 26], [150, 4], [60, 14]] as const) {
      g.lineWidth = w;
      g.beginPath();
      g.arc(180, 300, r, 0, Math.PI * 2);
      g.stroke();
    }
  },
};
