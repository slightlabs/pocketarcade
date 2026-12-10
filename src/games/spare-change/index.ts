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
import { changeOf, countUp, CUSTOMERS, DAYS, dayStars, fewestWith, grouped, judge, LEVELS, makeDaySale, makeSale, sum, type Sale, type Shop } from './logic';
import { readJSON, writeJSON } from '../../storage/safeStorage';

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

const KEY = 'spare-change:shop';
type Screen = 'menu' | 'classic' | 'map' | 'day' | 'dayEnd';
const SHOP_COL: Record<Shop, [string, string]> = {
  sweets: ['#ec4899', '#fdf2f8'],
  bakery: ['#d97706', '#fffbeb'],
  toys: ['#2563eb', '#eff6ff'],
  market: ['#16a34a', '#f0fdf4'],
  books: ['#7c3aed', '#f5f3ff'],
  cinema: ['#dc2626', '#fef2f2'],
};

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
  let screen: Screen = 'menu';
  let lastMode: 'classic' | 'day' | null = null;
  let di = 0;
  const stars: number[] = DAYS.map(() => 0);
  let restored = false;
  let hits: { x: number; y: number; w: number; h: number; on: () => void; off?: boolean }[] = [];
  let mfocus = 0;
  let showMFocus = false;
  const totalStars = () => stars.reduce((a, b) => a + b, 0);
  const unlocked = () => {
    const i = stars.findIndex((v) => v === 0);
    return i < 0 ? DAYS.length - 1 : i;
  };
  const customers = () => (screen === 'classic' ? CUSTOMERS : DAYS[di]!.customers);
  /** A coin the till has run out of. */
  const outOf = (c: number) => sale.stock?.[c] === 0;

  const coins = () => LEVELS[diff].coins;
  const coinBtns = () => coins().map((_, i) => coinBtn(i, coins().length));
  const status = () => ctx.onStatus?.(screen === 'classic' ? S.customer(Math.min(n + 1, CUSTOMERS), CUSTOMERS) : S.shopStatus(totalStars()));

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
    if (c === undefined || given.length >= 14 || outOf(c)) return;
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
      if (screen === 'classic') ctx.onScore(score);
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
    if (n >= customers()) {
      if (screen === 'classic') return finish();
      const st = dayStars(DAYS[di]!, rights, fewestCount);
      stars[di] = Math.max(stars[di]!, st);
      writeJSON(KEY, { stars });
      screen = 'dayEnd';
      mfocus = 0;
      if (st) for (let k = 0; k < 4; k++) setTimeout(() => beep(ctx.settings.sound, 660 * 2 ** (k / 4), 120, 'triangle'), k * 100);
      status();
      return;
    }
    sale = screen === 'classic' ? makeSale(rng, diff) : makeDaySale(rng, DAYS[di]!, n);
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

  const awning = (g: CanvasRenderingContext2D, col: string) => {
    for (let k = 0; k < 10; k++) {
      g.fillStyle = k % 2 ? '#f8fafc' : col;
      g.fillRect(k * 40, 0, 40, 12);
      g.beginPath();
      g.arc(k * 40 + 20, 12, 20, 0, Math.PI);
      g.fill();
    }
  };

  const renderTill = (g: CanvasRenderingContext2D) => {
    clear(g, W, H);
    const day = screen === 'day' ? DAYS[di]! : null;
    if (day) {
      awning(g, SHOP_COL[day.shop][0]);
      text(g, `${S.shops[day.shop]} · ${S.customer(Math.min(n + 1, customers()), customers())}`, W / 2, 44, `700 13px ${MONO}`, '#e2e8f0');
    } else text(g, S.customer(Math.min(n + 1, CUSTOMERS), CUSTOMERS), 30, 26, `600 14px ${MONO}`, palette.muted, 'left');
    const top = day ? 58 : 46;

    // The sale.
    g.fillStyle = palette.panel;
    roundRectPath(g, 30, top, 340, 156 - 46 - (top - 46), 16);
    g.fill();
    const mid = top + (156 - top) / 2;
    if (sale.items && !verdict) {
      // A basket: add it up first.
      text(g, S.basket, 115, top + 20, '600 15px system-ui, sans-serif', palette.amber);
      const line = sale.items.join(' + ');
      text(g, line, 125, mid + 12, `800 ${Math.min(28, Math.floor(330 / line.length))}px ${MONO}`, palette.text, 'center');
    } else {
      text(g, S.price, 115, top + 20, '600 15px system-ui, sans-serif', palette.muted);
      text(g, String(sale.price), 115, mid + 12, `800 ${day ? 38 : 44}px ${MONO}`, palette.text);
    }
    text(g, S.paid, 285, top + 20, '600 15px system-ui, sans-serif', palette.muted);
    if (sale.extra) {
      const extra = fewestWith(sale.extra, coins()) ?? [];
      drawCoin(g, sale.paid - sale.extra, 262, mid + 12, 22);
      text(g, '+', 306, mid + 12, `800 18px ${MONO}`, palette.text);
      extra.forEach((c, k) => drawCoin(g, c, 330 + k * 26, mid + 12, 12));
    } else drawCoin(g, sale.paid, 285, mid + 12, 26);
    if (!sale.items || verdict) text(g, '→', W / 2, mid + 6, `800 28px ${MONO}`, palette.muted);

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
        const out = outOf(coins()[i]!);
        drawButton(g, b, '', { focus: focus === i, key: String(i + 1), state: out ? 'disabled' : 'normal' });
        g.globalAlpha = out ? 0.3 : 1;
        drawCoin(g, coins()[i]!, b.x + b.w / 2, b.y + b.h / 2, 27);
        g.globalAlpha = 1;
        if (out) {
          g.strokeStyle = palette.red;
          g.lineWidth = 3;
          g.beginPath();
          g.moveTo(b.x + 14, b.y + 14);
          g.lineTo(b.x + b.w - 14, b.y + b.h - 14);
          g.stroke();
          text(g, S.out, b.x + b.w / 2, b.y + b.h - 10, '800 11px system-ui, sans-serif', palette.red);
        }
      });
      if (sale.stock) text(g, S.lowTill, W / 2, 546, '700 13px system-ui, sans-serif', palette.amber);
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
    const best = fewestWith(change, coins(), sale.stock) ?? [];
    wrapText(g, S.fewest(best.join(' + '), best.length), W / 2, y, 316, 21);
    if (sale.items) text(g, S.basketSum(sale.items.join(' + '), sale.price), W / 2, 536, '600 13px system-ui, sans-serif', palette.muted);
    drawButton(g, NEXT, n + 1 >= customers() ? S.finish : S.next, { state: 'selected', focus: focus >= 0, font: '700 17px system-ui, sans-serif' });
  };

  const button = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, label: string, col: string, on: () => void) => {
    g.fillStyle = col;
    roundRectPath(g, x, y, w, h, 14);
    g.fill();
    if (showMFocus && hits.length === mfocus) {
      g.strokeStyle = palette.amber;
      g.lineWidth = 3;
      g.stroke();
    }
    text(g, label, x + w / 2, y + h / 2 + 1, '800 18px system-ui, sans-serif', '#fff');
    hits.push({ x, y, w, h, on });
  };
  const renderMenu = (g: CanvasRenderingContext2D) => {
    clear(g, W, H);
    awning(g, '#16a34a');
    // A till with a few coins.
    g.fillStyle = '#334155';
    roundRectPath(g, 120, 90, 160, 90, 12);
    g.fill();
    g.fillStyle = '#0f172a';
    roundRectPath(g, 140, 104, 120, 30, 6);
    g.fill();
    text(g, '0.00', 200, 120, `800 20px ${MONO}`, '#4ade80');
    [1, 5, 10, 50].forEach((c, k) => drawCoin(g, c, 145 + k * 37, 160, 14));
    text(g, S.title, W / 2, 232, '900 34px Georgia, serif', '#fef3c7');
    button(g, 60, 274, W - 120, 60, S.shopBtn(totalStars(), DAYS.length * 3), '#16a34a', openMap);
    text(g, S.shopHint, W / 2, 352, '600 13px system-ui, sans-serif', '#bbf7d0');
    button(g, 60, 384, W - 120, 56, S.classic, '#2563eb', startClassic);
    text(g, S.classicHint, W / 2, 458, '600 13px system-ui, sans-serif', '#bfdbfe');
  };
  const renderMap = (g: CanvasRenderingContext2D) => {
    clear(g, W, H);
    text(g, S.shopTitle, W / 2, 32, '900 26px Georgia, serif', '#fef3c7');
    text(g, `★ ${totalStars()} / ${DAYS.length * 3}`, W / 2, 60, '800 14px system-ui, sans-serif', '#fde047');
    const top = unlocked();
    for (let i = 0; i < DAYS.length; i++) {
      const d = DAYS[i]!;
      const x = 22 + (i % 3) * 122;
      const y = 82 + Math.floor(i / 3) * 128;
      const can = i <= top;
      const [col, light] = SHOP_COL[d.shop];
      g.fillStyle = can ? light : 'rgba(255,255,255,0.06)';
      roundRectPath(g, x, y, 110, 116, 14);
      g.fill();
      if (showMFocus && hits.length === mfocus) {
        g.strokeStyle = palette.amber;
        g.lineWidth = 3;
        g.stroke();
      }
      if (can) {
        g.save();
        g.beginPath();
        g.rect(x, y, 110, 30);
        g.clip();
        for (let k = 0; k < 4; k++) {
          g.fillStyle = k % 2 ? '#fff' : col;
          g.fillRect(x + k * 28, y, 28, 22);
        }
        g.restore();
        text(g, S.day(i + 1), x + 55, y + 42, '900 14px system-ui, sans-serif', '#0f172a');
        text(g, S.shops[d.shop], x + 55, y + 60, '700 12px system-ui, sans-serif', col);
        text(g, d.twists.length ? d.twists.map((t) => S.twists[t]).join(' · ') : S.plain, x + 55, y + 78, '600 10px system-ui, sans-serif', '#475569');
        for (let k = 0; k < 3; k++) text(g, '★', x + 37 + k * 18, y + 100, '900 16px system-ui, sans-serif', k < stars[i]! ? '#f59e0b' : 'rgba(51,65,85,0.22)');
      } else text(g, '🔒', x + 55, y + 58, '20px system-ui, sans-serif', '#fff');
      hits.push({ x, y, w: 110, h: 116, off: !can, on: () => startDay(i) });
    }
    button(g, 140, H - 44, W - 280, 34, S.back, '#334155', () => {
      screen = 'menu';
      mfocus = 0;
    });
  };
  const renderDayEnd = (g: CanvasRenderingContext2D) => {
    clear(g, W, H);
    const d = DAYS[di]!;
    awning(g, SHOP_COL[d.shop][0]);
    const st = dayStars(d, rights, fewestCount);
    text(g, st ? S.dayDone : S.dayShort, W / 2, 150, '900 28px Georgia, serif', st ? '#fef3c7' : '#fca5a5');
    for (let k = 0; k < 3; k++) text(g, '★', W / 2 + (k - 1) * 52, 210, '900 44px system-ui, sans-serif', k < st ? '#fde047' : 'rgba(255,255,255,0.2)');
    text(g, S.dayLine(rights, d.customers, fewestCount), W / 2, 260, '700 15px system-ui, sans-serif', '#e2e8f0');
    if (st && di + 1 < DAYS.length) button(g, 80, 300, W - 160, 52, S.nextDay, '#16a34a', () => startDay(di + 1));
    else button(g, 80, 300, W - 160, 52, S.again, '#16a34a', () => startDay(di));
    button(g, 80, 366, W - 160, 44, S.map, '#334155', openMap);
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    hits = [];
    if (screen === 'menu') renderMenu(g);
    else if (screen === 'map') renderMap(g);
    else if (screen === 'dayEnd') renderDayEnd(g);
    else renderTill(g);
  };

  const loop = createLoop(() => {}, render);

  const begin = () => {
    n = 0;
    given = [];
    verdict = null;
    score = 0;
    rights = 0;
    fewestCount = 0;
    focus = -1;
    over = false;
    ctx.onScore(0);
  };
  const startClassic = () => {
    lastMode = 'classic';
    screen = 'classic';
    diff = toDifficulty(ctx.variant());
    begin();
    sale = makeSale(rng, diff);
    status();
  };
  const startDay = (i: number) => {
    lastMode = 'day';
    screen = 'day';
    di = i;
    diff = DAYS[i]!.level;
    begin();
    sale = makeDaySale(rng, DAYS[i]!, 0);
    status();
  };
  const openMap = () => {
    lastMode = 'day';
    screen = 'map';
    mfocus = unlocked();
    status();
  };

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    tapper.cancel();
    showMFocus = false;
    if (!restored) {
      restored = true;
      const saved = readJSON<{ stars?: number[] } | null>(KEY, null);
      if (saved && Array.isArray(saved.stars)) saved.stars.forEach((v, i) => i < DAYS.length && (stars[i] = Math.max(0, Math.min(3, v | 0))));
    }
    // Play again goes straight back to the mode you were playing.
    if (lastMode === 'classic') startClassic();
    else if (lastMode === 'day') openMap();
    else {
      screen = 'menu';
      mfocus = 0;
      over = false;
      ctx.onScore(0);
      status();
    }
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    Object.assign(window, { __change: () => ({ sale, given, verdict, n, coins: coins(), stars, startDay, startClassic }) });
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
      if (screen !== 'classic' && screen !== 'day') {
        if (a.type === 'pointer') {
          const tap = tapper.handle(a);
          if (!tap) return;
          showMFocus = false;
          for (let i = hits.length - 1; i >= 0; i--) {
            const h = hits[i]!;
            if (tap.x >= h.x && tap.x <= h.x + h.w && tap.y >= h.y && tap.y <= h.y + h.h) {
              if (!h.off) h.on();
              break;
            }
          }
        } else if (a.type === 'direction' && a.pressed) {
          showMFocus = true;
          const k = Math.max(1, hits.length);
          mfocus = (mfocus + (a.dir === 'up' || a.dir === 'left' ? k - 1 : 1)) % k;
        } else if (a.type === 'primary') {
          showMFocus = true;
          const h = hits[Math.min(Math.max(0, mfocus), hits.length - 1)];
          if (h && !h.off) h.on();
        }
        if (!loop.running) render();
        return;
      }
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
