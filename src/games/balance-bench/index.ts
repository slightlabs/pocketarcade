import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { clear, palette, prepareContext, roundRectPath } from '../shared/canvas';
import { createRng } from '../shared/math';
import { toDifficulty, type Difficulty } from '../shared/difficulty';
import { beep, haptic } from '../shared/sound';
import { createTapper, drawButton, hit, text, wrapText, type Btn } from '../shared/ui';
import { pickStrings } from '../shared/i18n';
import { PROGRESS_WORDS, recentAverage } from '../shared/progress';
import { checkGuess, generatePuzzle, PUZZLES, puzzlePoints, solveSteps, type Puzzle, type Side } from './logic';
import { STRINGS } from './strings';

const W = 400;
const H = 700;
const MONO = 'ui-monospace, Menlo, Consolas, monospace';
const SHAPE_COLORS = [palette.amber, palette.cyan, palette.violet, palette.red];
const SCALES_TOP = 44;
const SCALES_BOTTOM = 456;

const padBtn = (i: number): Btn => ({ x: 30 + (i % 6) * 58, y: 562 + Math.floor(i / 6) * 62, w: 50, h: 54 });
/** Keys 1–9 then erase; Check takes the last two places of the second row. */
const PAD = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((_, i) => padBtn(i));
const CHECK: Btn = { x: 30 + 4 * 58, y: 624, w: 108, h: 54 };
const NEXT: Btn = { x: 120, y: 612, w: 160, h: 54 };

function drawShape(g: CanvasRenderingContext2D, shape: number, cx: number, cy: number, r: number): void {
  g.fillStyle = SHAPE_COLORS[shape]!;
  g.beginPath();
  if (shape === 0) {
    g.moveTo(cx, cy - r);
    g.lineTo(cx + r, cy + r * 0.8);
    g.lineTo(cx - r, cy + r * 0.8);
  } else if (shape === 1) g.arc(cx, cy, r * 0.92, 0, Math.PI * 2);
  else if (shape === 2) g.rect(cx - r * 0.82, cy - r * 0.82, r * 1.64, r * 1.64);
  else {
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 ? r * 0.45 : r * 1.05;
      g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    }
  }
  g.closePath();
  g.fill();
}

export default function createBalanceBench(ctx: GameContext): Game {
  const rng = createRng();
  let S = pickStrings(STRINGS, ctx.locale());
  let diff: Difficulty = 'normal';
  let index = 0;
  let puzzle: Puzzle;
  let guess: number[] = [];
  let sel = 0;
  let marks: boolean[] | null = null;
  let wrongChecks = 0;
  let firstTime = 0; // puzzles this run solved without a wrong check
  let results: number[] = [];
  let banner: { points: number; steps: string[] | null } | null = null;
  let note = '';
  const tapper = createTapper();

  const total = () => results.reduce((a, b) => a + b, 0);
  const k = () => puzzle.weights.length;
  const slotBtn = (i: number): Btn => {
    const w = (340 - (k() - 1) * 10) / k();
    return { x: 30 + i * (w + 10), y: 470, w, h: 64 };
  };
  const status = () => ctx.onStatus?.(S.puzzle(Math.min(index + 1, PUZZLES), PUZZLES));

  const load = () => {
    puzzle = generatePuzzle(rng, diff, index);
    guess = new Array<number>(k()).fill(0);
    sel = 0;
    marks = null;
    wrongChecks = 0;
    banner = null;
    note = '';
    status();
  };

  const setDigit = (d: number) => {
    if (banner) return;
    guess[sel] = d;
    if (marks) marks[sel] = false;
    note = '';
    beep(ctx.settings.sound, 500 + d * 30, 25);
    if (d) {
      // Move on to the next empty slot, if any.
      for (let step = 1; step <= k(); step++) {
        const j = (sel + step) % k();
        if (!guess[j]) {
          sel = j;
          break;
        }
      }
    }
  };

  const check = () => {
    if (banner) return;
    if (guess.some((g) => !g)) {
      note = S.fillAll;
      sel = guess.findIndex((g) => !g);
      return;
    }
    const wrong = checkGuess(puzzle, guess);
    if (wrong.some(Boolean)) {
      wrongChecks++;
      marks = wrong;
      sel = wrong.findIndex(Boolean);
      note = S.notRight(wrong.filter(Boolean).length);
      beep(ctx.settings.sound, 170, 140, 'square');
      haptic(ctx.settings.vibration, 25);
      return;
    }
    const points = puzzlePoints(wrongChecks);
    if (!wrongChecks) firstTime++;
    results.push(points);
    ctx.onScore(total());
    banner = { points, steps: solveSteps(puzzle, true, S.steps) };
    beep(ctx.settings.sound, 700, 140, 'triangle');
    haptic(ctx.settings.vibration, 15);
  };

  const next = () => {
    if (!banner) return;
    index++;
    if (index >= PUZZLES) {
      banner = null;
      loop.stop();
      render();
      if (ctx.onProgress) {
        const earlier = ctx.history?.() ?? [];
        const W = pickStrings(PROGRESS_WORDS, ctx.locale());
        const stats = { firstTime, puzzles: PUZZLES };
        const lines = [W.compare(S.pointsLabel, total(), recentAverage(earlier.map((r) => r.score)))];
        const past = earlier.slice(-9);
        const sum = (k: string) => past.reduce((a, r) => a + (r.stats[k] ?? 0), 0);
        lines.push(S.firstTime(firstTime, PUZZLES, past.length ? sum('firstTime') / Math.max(1, sum('puzzles')) : null));
        ctx.onProgress(stats, lines);
      }
      ctx.onGameOver(total());
      return;
    }
    load();
  };

  const drawSide = (g: CanvasRenderingContext2D, s: Side, cx: number, baseY: number, size: number) => {
    const items: (number | 'w')[] = [];
    s.shapes.forEach((n, i) => {
      for (let c = 0; c < n; c++) items.push(i);
    });
    if (s.weight) items.push('w');
    const step = size * 2.3;
    let x = cx - ((items.length - 1) * step) / 2;
    for (const it of items) {
      if (it === 'w') {
        g.fillStyle = '#64748b';
        g.beginPath();
        g.moveTo(x - size * 0.8, baseY - size * 1.9);
        g.lineTo(x + size * 0.8, baseY - size * 1.9);
        g.lineTo(x + size * 1.05, baseY);
        g.lineTo(x - size * 1.05, baseY);
        g.closePath();
        g.fill();
        text(g, String(s.weight), x, baseY - size * 0.9, `800 ${Math.round(size * 1.1)}px ${MONO}`, '#f8fafc');
      } else drawShape(g, it, x, baseY - size, size);
      x += step;
    }
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    clear(g, W, H);

    text(g, S.puzzle(Math.min(index + 1, PUZZLES), PUZZLES), 30, 22, `600 14px ${MONO}`, palette.muted, 'left');
    text(g, S.allBalance, 370, 22, '600 14px system-ui, sans-serif', palette.muted, 'right');

    const n = puzzle.scales.length;
    const rowH = Math.min(124, (SCALES_BOTTOM - SCALES_TOP) / n);
    const size = Math.min(15, rowH * 0.13);
    const top = SCALES_TOP + (SCALES_BOTTOM - SCALES_TOP - rowH * n) / 2;
    puzzle.scales.forEach((sc, r) => {
      const y0 = top + r * rowH;
      const beamY = y0 + rowH * 0.62;
      // Stand and beam.
      g.fillStyle = '#33415f';
      g.beginPath();
      g.moveTo(W / 2, beamY + 2);
      g.lineTo(W / 2 + 16, y0 + rowH - 8);
      g.lineTo(W / 2 - 16, y0 + rowH - 8);
      g.closePath();
      g.fill();
      g.fillStyle = palette.muted;
      roundRectPath(g, 38, beamY, 326, 5, 2.5);
      g.fill();
      g.fillStyle = palette.panel;
      roundRectPath(g, 40, beamY - 4, 150, 5, 2);
      g.fill();
      roundRectPath(g, 210, beamY - 4, 150, 5, 2);
      g.fill();
      text(g, '=', W / 2, beamY - size * 1.2, `800 ${Math.round(size * 1.8)}px ${MONO}`, palette.muted);
      // Numbered so the worked steps can say "scale 2".
      text(g, String(r + 1), 22, beamY + 2, `700 13px ${MONO}`, palette.muted);
      drawSide(g, sc.left, 115, beamY - 5, size);
      drawSide(g, sc.right, 285, beamY - 5, size);
    });

    // Answer slots.
    puzzle.weights.forEach((_, i) => {
      const b = slotBtn(i);
      const state = marks?.[i] ? 'bad' : i === sel && !banner ? 'selected' : 'normal';
      drawButton(g, b, '', { state });
      const r = Math.min(14, b.w * 0.16);
      drawShape(g, i, b.x + b.w * 0.3, b.y + b.h / 2, r);
      text(g, `= ${guess[i] || '?'}`, b.x + b.w * 0.66, b.y + b.h / 2 + 1, `800 ${b.w > 90 ? 24 : 20}px ${MONO}`, guess[i] ? palette.text : palette.amber);
      if (marks?.[i]) text(g, '✗', b.x + b.w - 10, b.y + 12, '800 14px system-ui, sans-serif', palette.red);
    });
    text(g, note || S.hint, W / 2, 548, '500 13px system-ui, sans-serif', note ? palette.red : palette.muted);

    PAD.forEach((b, i) => drawButton(g, b, i < 9 ? String(i + 1) : '⌫', { font: `800 22px ${MONO}`, state: banner ? 'disabled' : 'normal' }));
    drawButton(g, CHECK, S.check, { state: banner ? 'disabled' : 'selected', font: '700 18px system-ui, sans-serif' });

    if (banner) {
      g.fillStyle = 'rgba(11,21,48,0.9)';
      g.fillRect(0, 0, W, H);
      g.fillStyle = palette.panel;
      roundRectPath(g, 24, 40, 352, 644, 18);
      g.fill();
      text(g, S.balanced, W / 2, 84, '800 28px system-ui, sans-serif', '#4ade80');
      text(g, S.points(banner.points, wrongChecks), W / 2, 120, `700 16px ${MONO}`, palette.text);
      text(g, S.howTo, W / 2, 160, '700 15px system-ui, sans-serif', palette.muted);
      g.font = '500 15px system-ui, sans-serif';
      g.fillStyle = palette.text;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      let y = 190;
      const steps = banner.steps ?? [
        S.compareHint,
        S.weights(puzzle.weights.map((w, i) => `${S.steps.name(i)} ${w}`).join(', ')),
      ];
      for (const s of steps) y = wrapText(g, s, W / 2, y, 316, 21) + 8;
      drawButton(g, NEXT, index + 1 >= PUZZLES ? S.finish : S.nextPuzzle, { state: 'selected', font: '700 18px system-ui, sans-serif' });
    }
  };

  const loop = createLoop(() => {}, render);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    diff = toDifficulty(ctx.variant());
    index = 0;
    results = [];
    firstTime = 0;
    tapper.cancel();
    load();
    ctx.onScore(0);
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    (window as unknown as { __balance?: () => unknown }).__balance = () => ({ puzzle, guess, sel, index, results, banner });
  }

  return {
    start: () => loop.start(),
    pause: () => {
      tapper.cancel();
      loop.stop();
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (a.type === 'pointer') {
        const tap = tapper.handle(a);
        if (!tap) return;
        if (banner) {
          if (hit(NEXT, tap.x, tap.y)) next();
          return;
        }
        for (let i = 0; i < k(); i++) {
          if (hit(slotBtn(i), tap.x, tap.y)) {
            sel = i;
            return;
          }
        }
        const p = PAD.findIndex((b) => hit(b, tap.x, tap.y));
        if (p >= 0) setDigit(p < 9 ? p + 1 : 0);
        else if (hit(CHECK, tap.x, tap.y)) check();
      } else if (a.type === 'digit') {
        setDigit(a.value);
      } else if (a.type === 'direction' && a.pressed && !banner) {
        if (a.dir === 'left') sel = (sel + k() - 1) % k();
        if (a.dir === 'right') sel = (sel + 1) % k();
      } else if (a.type === 'primary') {
        if (banner) next();
        else check();
      }
    },
    dispose: () => loop.stop(),
  };
}
