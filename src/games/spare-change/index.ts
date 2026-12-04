import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { clear, palette, prepareContext, roundRectPath } from '../shared/canvas';
import { createRng } from '../shared/math';
import { beep, haptic } from '../shared/sound';
import { toDifficulty, type Difficulty } from '../shared/difficulty';
import { createTapper, drawButton, hit, nextFocus, text, wrapText, type Btn } from '../shared/ui';
import { pickStrings } from '../shared/i18n';
import { PROGRESS_WORDS, recentAverage } from '../shared/progress';
import { STRINGS } from './strings';
import { changeOf, countUp, CUSTOMERS, fewest, grouped, judge, LEVELS, makeSale, sum, type Sale } from './logic';

const W = 400;
const H = 640;
const MONO = 'ui-monospace, Menlo, Consolas, monospace';

const coinBtn = (i: number, n: number): Btn => {
  const perRow = 4;
  const rows = Math.ceil(n / perRow);
  const inRow = Math.min(perRow, n - Math.floor(i / perRow) * perRow);
  const size = 78;
  const gap = 10;
  const x0 = (W - (inRow * size + (inRow - 1) * gap)) / 2;
  return { x: x0 + (i % perRow) * (size + gap), y: (rows === 1 ? 336 : 290) + Math.floor(i / perRow) * (size + gap), w: size, h: size };
};
const UNDO: Btn = { x: 30, y: 482, w: 106, h: 52 };
const CLEAR: Btn = { x: 146, y: 482, w: 96, h: 52 };
const GIVE: Btn = { x: 252, y: 482, w: 118, h: 52 };
const NEXT: Btn = { x: 80, y: 560, w: 240, h: 54 };

const COIN_COLORS: Record<number, string> = { 1: '#b45309', 2: '#b45309', 5: '#a16207', 10: '#94a3b8', 20: '#94a3b8', 50: '#ca8a04' };

function drawCoin(g: CanvasRenderingContext2D, value: number, cx: number, cy: number, r: number) {
  if (value >= 100) {
    // A note.
    g.fillStyle = value >= 200 ? '#0f766e' : '#166534';
    roundRectPath(g, cx - r * 1.25, cy - r * 0.72, r * 2.5, r * 1.44, 6);
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.35)';
    g.lineWidth = 1.5;
    g.stroke();
    text(g, String(value), cx, cy + 1, `800 ${Math.round(r * 0.62)}px ${MONO}`, '#ecfdf5');
    return;
  }
  g.fillStyle = COIN_COLORS[value] ?? '#94a3b8';
  g.beginPath();
  g.arc(cx, cy, r * (value >= 10 ? 1 : 0.86), 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.45)';
  g.lineWidth = 2;
  g.stroke();
  text(g, String(value), cx, cy + 1, `800 ${Math.round(r * 0.72)}px ${MONO}`, '#0b1530');
}

export default function createSpareChange(ctx: GameContext): Game {
  const rng = createRng();
  let S = pickStrings(STRINGS, ctx.locale());
  let diff: Difficulty = 'normal';
  let n = 0;
  let sale: Sale = makeSale(rng, diff);
  let given: number[] = [];
  let verdict: ReturnType<typeof judge> | null = null;
  let score = 0;
  let rights = 0;
  let fewestCount = 0;
  let focus = -1;
  let over = false;
  const tapper = createTapper();

  const coins = () => LEVELS[diff].coins;
  const coinBtns = () => coins().map((_, i) => coinBtn(i, coins().length));
  const status = () => ctx.onStatus?.(S.customer(Math.min(n + 1, CUSTOMERS), CUSTOMERS));

  const finish = () => {
    over = true;
    loop.stop();
    render();
    ctx.onShareText?.(S.share(rights, CUSTOMERS, fewestCount));
    if (ctx.onProgress) {
      const earlier = ctx.history?.() ?? [];
      const PW = pickStrings(PROGRESS_WORDS, ctx.locale());
      const stats = { correct: rights, fewest: fewestCount, customers: CUSTOMERS };
      const past = earlier.slice(-9);
      const total = (k: string) => past.reduce((a, r) => a + (r.stats[k] ?? 0), 0);
      ctx.onProgress(stats, [
        PW.compare(S.rightChange, rights, recentAverage(earlier.map((r) => r.stats.correct ?? 0))),
        S.fewestLine(fewestCount, CUSTOMERS, past.length ? total('fewest') / Math.max(1, total('customers')) : null),
      ]);
    }
    ctx.onGameOver(score);
  };

  const addCoin = (i: number) => {
    if (verdict || over) return;
    const c = coins()[i];
    if (c === undefined || given.length >= 14) return;
    given.push(c);
    beep(ctx.settings.sound, 900 + i * 40, 30, 'triangle');
  };

  const give = () => {
    if (verdict || over || !given.length) return;
    verdict = judge(sale, given, coins());
    if (verdict.right) {
      score += verdict.points;
      rights++;
      if (verdict.fewestCoins) fewestCount++;
      ctx.onScore(score);
      beep(ctx.settings.sound, verdict.fewestCoins ? 990 : 760, 140, 'triangle');
    } else {
      beep(ctx.settings.sound, 180, 160, 'square');
      haptic(ctx.settings.vibration, 30);
    }
    focus = focus >= 0 ? 0 : -1;
  };

  const next = () => {
    if (!verdict) return;
    n++;
    if (n >= CUSTOMERS) return finish();
    sale = makeSale(rng, diff);
    given = [];
    verdict = null;
    if (focus >= 0) focus = 0;
    status();
  };

  const press = (i: number) => {
    const k = coins().length;
    if (i < k) addCoin(i);
    else if (i === k) given.pop();
    else if (i === k + 1) given = [];
    else give();
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    clear(g, W, H);
    text(g, S.customer(Math.min(n + 1, CUSTOMERS), CUSTOMERS), 30, 26, `600 14px ${MONO}`, palette.muted, 'left');

    // The sale.
    g.fillStyle = palette.panel;
    roundRectPath(g, 30, 46, 340, 110, 16);
    g.fill();
    text(g, S.price, 115, 76, '600 15px system-ui, sans-serif', palette.muted);
    text(g, String(sale.price), 115, 118, `800 44px ${MONO}`, palette.text);
    text(g, S.paid, 285, 76, '600 15px system-ui, sans-serif', palette.muted);
    drawCoin(g, sale.paid, 285, 118, 26);
    text(g, '→', W / 2, 112, `800 28px ${MONO}`, palette.muted);

    // What has been given so far.
    g.fillStyle = '#101c3a';
    roundRectPath(g, 30, 170, 340, 100, 14);
    g.fill();
    if (!given.length) text(g, S.tapCoins, W / 2, 220, '500 15px system-ui, sans-serif', palette.muted);
    else {
      const groups = grouped(given);
      const slot = Math.min(80, 320 / groups.length);
      groups.forEach(([value, count], k) => {
        const cx = 30 + 10 + slot * k + slot / 2;
        drawCoin(g, value, cx, 206, Math.min(22, slot / 2.8));
        text(g, `×${count}`, cx, 246, `700 14px ${MONO}`, palette.text);
      });
    }

    if (!verdict) {
      text(g, S.given(sum(given)), W / 2, 272 - (coins().length > 4 ? 0 : -8), `600 13px ${MONO}`, palette.muted);
      coinBtns().forEach((b, i) => {
        drawButton(g, b, '', { focus: focus === i, key: String(i + 1) });
        drawCoin(g, coins()[i]!, b.x + b.w / 2, b.y + b.h / 2, 27);
      });
      const k = coins().length;
      drawButton(g, UNDO, S.undo, { focus: focus === k, state: given.length ? 'normal' : 'disabled', font: '700 16px system-ui, sans-serif' });
      drawButton(g, CLEAR, S.clear, { focus: focus === k + 1, state: given.length ? 'normal' : 'disabled', font: '700 16px system-ui, sans-serif' });
      drawButton(g, GIVE, S.give, { focus: focus === k + 2, state: given.length ? 'selected' : 'disabled', font: '700 17px system-ui, sans-serif' });
      return;
    }

    // The verdict and the shopkeeper's working.
    const change = changeOf(sale);
    const ok = verdict.right;
    g.fillStyle = palette.panel;
    roundRectPath(g, 30, 284, 340, 260, 16);
    g.fill();
    g.strokeStyle = ok ? '#4ade80' : palette.red;
    g.lineWidth = 2.5;
    g.stroke();
    text(g, ok ? S.right(verdict.points) : S.wrong(sum(given), change), W / 2, 314, `800 ${ok ? 20 : 16}px system-ui, sans-serif`, ok ? '#4ade80' : palette.red);
    let y = 346;
    if (verdict.fewestCoins) {
      text(g, S.fewestBonus, W / 2, y, '700 15px system-ui, sans-serif', palette.amber);
      y += 28;
    }
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '500 15px system-ui, sans-serif';
    g.fillStyle = palette.text;
    const steps = countUp(sale, coins())
      .map((s) => `+${s.coin} → ${s.to}`)
      .join(', ');
    y = wrapText(g, S.countUp(sale.price, steps), W / 2, y, 316, 21) + 8;
    const best = fewest(change, coins());
    wrapText(g, S.fewest(best.join(' + '), best.length), W / 2, y, 316, 21);
    drawButton(g, NEXT, n + 1 >= CUSTOMERS ? S.finish : S.next, { state: 'selected', focus: focus >= 0, font: '700 17px system-ui, sans-serif' });
  };

  const loop = createLoop(() => {}, render);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    diff = toDifficulty(ctx.variant());
    n = 0;
    sale = makeSale(rng, diff);
    given = [];
    verdict = null;
    score = 0;
    rights = 0;
    fewestCount = 0;
    focus = -1;
    over = false;
    tapper.cancel();
    ctx.onScore(0);
    status();
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    (window as unknown as { __change?: () => unknown }).__change = () => ({ sale, given, verdict, n, coins: coins() });
  }

  const buttons = (): Btn[] => (verdict ? [NEXT] : [...coinBtns(), UNDO, CLEAR, GIVE]);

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
      if (over) return;
      if (a.type === 'pointer') {
        const tap = tapper.handle(a);
        if (!tap) return;
        focus = -1;
        if (verdict) {
          if (hit(NEXT, tap.x, tap.y)) next();
          return;
        }
        const i = buttons().findIndex((b) => hit(b, tap.x, tap.y));
        if (i >= 0) press(i);
      } else if (a.type === 'digit') {
        if (verdict) return;
        if (a.value === 0) given.pop();
        else addCoin(a.value - 1);
      } else if (a.type === 'direction' && a.pressed) {
        const btns = buttons();
        focus = focus < 0 || focus >= btns.length ? 0 : nextFocus(btns, focus, a.dir);
      } else if (a.type === 'primary') {
        if (verdict) next();
        else if (focus >= 0) press(focus);
        else give();
      }
      if (!loop.running) render();
    },
    dispose: () => loop.stop(),
  };
}
