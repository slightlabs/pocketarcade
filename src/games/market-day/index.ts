import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { palette, prepareContext, roundRectPath } from '../shared/canvas';
import { createRng } from '../shared/math';
import { beep, haptic } from '../shared/sound';
import { toDifficulty } from '../shared/difficulty';
import { dailyRng } from '../shared/daily';
import {
  buy,
  buyMax,
  buyPrice,
  buyStall,
  CARTS,
  createMarket,
  DAYS,
  GOODS,
  knownEvents,
  leftoverValue,
  load,
  nextDay,
  sell,
  sellAll,
  sellPrice,
  space,
  STALL,
  upgradeCart,
  type MarketState,
} from './logic';

export const W = 360;
export const H = 640;
const PAD = 12;
const NEWS_Y = 54;
const ROW = { y: 138, h: 80 };
const BTN = { w: 86, h: 32, gap: 6 };
const BX = W - PAD - BTN.w * 2 - BTN.gap;
const UPG = { y: ROW.y + ROW.h * 4 + 6, h: 46 };
const NEXT = { y: H - 60, h: 48 };
const COLOR = ['#facc15', '#60a5fa', '#5eead4', '#fb7185'];

/** Small drawn icons, so they look the same on every device (emoji fonts vary). */
function drawIcon(g: CanvasRenderingContext2D, i: number, x: number, y: number) {
  const col = COLOR[i]!;
  g.fillStyle = col;
  g.strokeStyle = col;
  g.lineWidth = 2;
  g.beginPath();
  if (i === 0) {
    // Grain: a stalk with three ears.
    g.moveTo(x, y + 9);
    g.lineTo(x, y - 6);
    g.stroke();
    for (const k of [-5, 0, 5]) {
      g.beginPath();
      g.ellipse(x + (k ? Math.sign(k) * 3 : 0), y - 2 + k * 0.6 - (k ? 0 : 6), 2.4, 4.2, k * 0.12, 0, Math.PI * 2);
      g.fill();
    }
  } else if (i === 1) {
    // Cloth: a striped bolt.
    g.fillRect(x - 8, y - 6, 16, 12);
    g.fillStyle = '#0b1530';
    g.fillRect(x - 8, y - 2, 16, 2);
    g.fillRect(x - 8, y + 2, 16, 1.5);
  } else if (i === 2) {
    // Glass: a vase.
    g.moveTo(x - 3, y - 9);
    g.lineTo(x + 3, y - 9);
    g.lineTo(x + 2, y - 5);
    g.quadraticCurveTo(x + 9, y + 1, x + 4, y + 9);
    g.lineTo(x - 4, y + 9);
    g.quadraticCurveTo(x - 9, y + 1, x - 2, y - 5);
    g.closePath();
    g.fill();
  } else {
    // Spice: a chilli.
    g.moveTo(x - 7, y - 4);
    g.quadraticCurveTo(x + 2, y - 7, x + 8, y + 8);
    g.quadraticCurveTo(x - 2, y + 2, x - 7, y - 1);
    g.closePath();
    g.fill();
    g.strokeStyle = '#4ade80';
    g.beginPath();
    g.moveTo(x - 7, y - 3);
    g.lineTo(x - 10, y - 8);
    g.stroke();
  }
}

export default function createMarketDay(ctx: GameContext): Game {
  const rng = createRng();
  const fresh = () => createMarket(ctx.daily ? dailyRng(ctx.daily, 'market-day') : rng, toDifficulty(ctx.variant()));
  let s: MarketState = fresh();
  let history: number[][] = GOODS.map((_, i) => [s.morning[i]!]);
  let cursor = 0;
  let keyboard = false;
  let flash: { i: number; good: boolean; t: number } | null = null;
  let toast = { text: '', t: 0 };
  let endT = -1;

  const status = () => ctx.onStatus?.(`Day ${s.day}/${DAYS} · ◆ ${s.gold} · Cart ${load(s)}/${space(s)}`);
  const say = (text: string) => (toast = { text, t: 1.6 });

  const update = (dt: number) => {
    if (flash && (flash.t += dt) > 0.35) flash = null;
    toast.t = Math.max(0, toast.t - dt);
    if (endT >= 0) {
      endT += dt;
      if (endT > 1.6) {
        endT = -1;
        loop.stop();
        render();
        ctx.onGameOver(s.gold);
      }
    }
  };

  const button = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, label: string, fill: string, on = true, size = 14) => {
    g.globalAlpha = on ? 1 : 0.35;
    g.fillStyle = fill;
    roundRectPath(g, x, y, w, h, 9);
    g.fill();
    g.fillStyle = palette.text;
    g.font = `800 ${size}px system-ui, sans-serif`;
    g.textAlign = 'center';
    g.fillText(label, x + w / 2, y + h / 2 + size * 0.36);
    g.globalAlpha = 1;
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    g.fillStyle = palette.bg;
    g.fillRect(0, 0, W, H);
    g.textBaseline = 'alphabetic';

    // Header.
    g.font = '800 18px system-ui, sans-serif';
    g.textAlign = 'left';
    g.fillStyle = palette.text;
    g.fillText(s.done ? 'Market closed' : `Day ${s.day} of ${DAYS}`, PAD, 30);
    g.textAlign = 'right';
    g.fillStyle = palette.amber;
    g.fillText(`◆ ${s.gold}`, W - PAD, 30);
    g.font = '600 12px system-ui, sans-serif';
    g.fillStyle = palette.muted;
    g.fillText(`Cart ${load(s)}/${space(s)}${s.stall ? ` · Stall +${STALL.income}/day` : ''}`, W - PAD, 46);

    // News.
    g.fillStyle = '#16264d';
    roundRectPath(g, PAD, NEWS_Y, W - PAD * 2, 76, 10);
    g.fill();
    g.textAlign = 'left';
    g.font = '700 11px system-ui, sans-serif';
    g.fillStyle = palette.muted;
    g.fillText('MARKET NEWS', PAD + 10, NEWS_Y + 17);
    const upcoming = knownEvents(s);
    const lines = upcoming.slice(0, 3).map((e) => {
      const d = e.day - s.day;
      const when = d <= 0 ? 'Now' : d === 1 ? 'Tomorrow' : `In ${d} days`;
      return { text: `${when}: ${e.text}`, up: e.mult > 1, now: d <= 0 };
    });
    if (!lines.length) lines.push({ text: 'A quiet market. No news yet.', up: true, now: false });
    lines.forEach((l, k) => {
      g.font = `${l.now ? 800 : 600} 13px system-ui, sans-serif`;
      g.fillStyle = upcoming.length ? (l.up ? '#fbbf24' : '#7dd3fc') : palette.muted;
      g.fillText(`${upcoming.length ? (l.up ? '▲ ' : '▼ ') : ''}${l.text}`, PAD + 10, NEWS_Y + 36 + k * 17);
    });

    // Goods.
    GOODS.forEach((good, i) => {
      const y = ROW.y + i * ROW.h;
      const sel = keyboard && cursor === i;
      g.fillStyle = flash && flash.i === i ? (flash.good ? 'rgba(74,222,128,0.18)' : 'rgba(248,113,113,0.18)') : sel ? '#1e3a5f' : '#111d3d';
      roundRectPath(g, PAD, y, W - PAD * 2, ROW.h - 6, 10);
      g.fill();
      if (sel) {
        g.strokeStyle = palette.violet;
        g.lineWidth = 2;
        roundRectPath(g, PAD, y, W - PAD * 2, ROW.h - 6, 10);
        g.stroke();
      }
      g.textAlign = 'left';
      drawIcon(g, i, PAD + 18, y + 19);
      g.font = '800 15px system-ui, sans-serif';
      g.fillStyle = COLOR[i]!;
      g.fillText(good.name, PAD + 34, y + 24);
      // Price trend sparkline.
      const h = history[i]!.slice(-6);
      const lo = Math.min(...h);
      const hi = Math.max(...h);
      g.strokeStyle = COLOR[i]!;
      g.globalAlpha = 0.7;
      g.lineWidth = 1.5;
      g.beginPath();
      h.forEach((v, k) => {
        const px = PAD + 100 + k * 9;
        const py = y + 24 - ((v - lo) / Math.max(1, hi - lo)) * 14;
        if (k) g.lineTo(px, py);
        else g.moveTo(px, py);
      });
      g.stroke();
      g.globalAlpha = 1;
      const today = s.morning[i]!;
      const was = s.yesterday[i]!;
      g.font = '700 13px system-ui, sans-serif';
      g.fillStyle = palette.text;
      g.fillText(`Buy ${buyPrice(s, i)} · Sell ${sellPrice(s, i)}`, PAD + 8, y + 46);
      if (today !== was) {
        g.fillStyle = today > was ? '#4ade80' : '#f87171';
        g.fillText(today > was ? '▲' : '▼', PAD + 8 + g.measureText(`Buy ${buyPrice(s, i)} · Sell ${sellPrice(s, i)} `).width, y + 46);
      }
      g.font = '600 12px system-ui, sans-serif';
      g.fillStyle = palette.muted;
      g.fillText(s.cargo[i] ? `You have ${s.cargo[i]} · paid ~${Math.round(s.paid[i]!)}` : `Usually about ${good.base}`, PAD + 8, y + 64);

      const can = !s.done && endT < 0;
      button(g, BX, y + 4, BTN.w, BTN.h, '− Sell 1', '#7f1d1d', can && s.cargo[i]! > 0);
      button(g, BX + BTN.w + BTN.gap, y + 4, BTN.w, BTN.h, '+ Buy 1', '#14532d', can && s.gold >= buyPrice(s, i) && load(s) < space(s));
      button(g, BX, y + 40, BTN.w, BTN.h, 'Sell all', '#3f1d2e', can && s.cargo[i]! > 0, 13);
      button(g, BX + BTN.w + BTN.gap, y + 40, BTN.w, BTN.h, 'Buy max', '#1e3a2f', can && s.gold >= buyPrice(s, i) && load(s) < space(s), 13);
    });

    // Upgrades.
    const nextCart = CARTS[s.cart + 1];
    const half = (W - PAD * 2 - 8) / 2;
    button(
      g,
      PAD,
      UPG.y,
      half,
      UPG.h,
      nextCart ? `Bigger cart ◆${nextCart.cost}` : 'Biggest cart',
      '#312e81',
      !!nextCart && s.gold >= nextCart.cost && !s.done,
      13,
    );
    button(g, PAD + half + 8, UPG.y, half, UPG.h, s.stall ? 'Stall owned ✓' : `Stall ◆${STALL.cost}`, '#713f12', !s.stall && s.gold >= STALL.cost && !s.done, 13);
    g.font = '500 11px system-ui, sans-serif';
    g.fillStyle = palette.muted;
    g.textAlign = 'center';
    g.fillText(nextCart ? `Room for ${nextCart.space} goods` : `Room for ${space(s)} goods`, PAD + half / 2, UPG.y + UPG.h + 14);
    g.fillText(`Earns ◆${STALL.income} every morning`, PAD + half + 8 + half / 2, UPG.y + UPG.h + 14);

    const last = s.day >= DAYS;
    const left = leftoverValue(s);
    button(
      g,
      PAD,
      NEXT.y,
      W - PAD * 2,
      NEXT.h,
      s.done ? `Final: ◆ ${s.gold}` : last ? `Close the market${left ? ` (leftovers +◆${left})` : ''}` : `Next day ▶`,
      s.done ? '#334155' : '#0f766e',
      true,
      16,
    );

    if (toast.t > 0) {
      g.globalAlpha = Math.min(1, toast.t * 3);
      g.font = '700 14px system-ui, sans-serif';
      const w = g.measureText(toast.text).width + 28;
      g.fillStyle = 'rgba(2,6,23,0.92)';
      roundRectPath(g, (W - w) / 2, NEXT.y - 44, w, 32, 16);
      g.fill();
      g.fillStyle = palette.text;
      g.textAlign = 'center';
      g.fillText(toast.text, W / 2, NEXT.y - 23);
      g.globalAlpha = 1;
    }
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    s = fresh();
    history = GOODS.map((_, i) => [s.morning[i]!]);
    cursor = 0;
    endT = -1;
    ctx.onScore(s.gold);
    status();
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    // Dev-only hook for scripts and tests; stripped from production builds.
    (window as unknown as { __marketState?: () => MarketState }).__marketState = () => s;
  }

  const changed = (i: number, good: boolean, ok: boolean, sound: number) => {
    if (!ok) {
      beep(ctx.settings.sound, 150, 50, 'triangle');
      return;
    }
    flash = { i, good, t: 0 };
    beep(ctx.settings.sound, sound, 40, 'square');
    haptic(ctx.settings.vibration, 8);
    ctx.onScore(s.gold);
    status();
    if (!loop.running) render();
  };

  const trade = (i: number, kind: 'buy' | 'sell' | 'max' | 'all') => {
    if (s.done || endT >= 0) return;
    if (kind === 'buy') {
      const ok = buy(s, i);
      if (!ok) say(load(s) >= space(s) ? 'Your cart is full' : 'Not enough gold');
      changed(i, false, ok, 520);
    } else if (kind === 'sell') changed(i, true, sell(s, i), 760);
    else if (kind === 'max') {
      const n = buyMax(s, i);
      if (n) say(`Bought ${n} ${GOODS[i]!.name.toLowerCase()}`);
      else say(load(s) >= space(s) ? 'Your cart is full' : 'Not enough gold');
      changed(i, false, n > 0, 520);
    } else {
      const before = s.gold;
      const n = sellAll(s, i);
      if (n) say(`Sold ${n} for ◆${s.gold - before}`);
      changed(i, true, n > 0, 880);
    }
  };

  const advance = () => {
    if (s.done || endT >= 0) return;
    const before = s.gold;
    nextDay(s);
    if (s.done) {
      if (s.gold > before) say(`Leftovers sold for ◆${s.gold - before}`);
      beep(ctx.settings.sound, 1046, 300, 'triangle');
      haptic(ctx.settings.vibration, [30, 40, 60]);
      ctx.onShareText?.(
        ctx.daily ? `PocketArcade Market Day · ${ctx.daily} · ◆ ${s.gold} gold` : `PocketArcade Market Day · ◆ ${s.gold} gold after ${DAYS} days`,
      );
      endT = 0;
    } else {
      GOODS.forEach((_, i) => history[i]!.push(s.morning[i]!));
      if (s.stall) say(`Your stall earned ◆${STALL.income}`);
      beep(ctx.settings.sound, 440, 80, 'triangle');
    }
    ctx.onScore(s.gold);
    status();
    if (!loop.running) render();
  };

  return {
    start: () => loop.start(),
    pause: () => loop.stop(),
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(action: InputAction) {
      if (action.type === 'pointer') {
        if (action.phase !== 'down') return;
        keyboard = false;
        const { x, y } = action;
        if (y >= NEXT.y && y <= NEXT.y + NEXT.h) return advance();
        if (y >= UPG.y && y <= UPG.y + UPG.h) {
          if (s.done) return;
          if (x < W / 2) {
            if (upgradeCart(s)) say(`Cart now holds ${space(s)}`);
            else say(CARTS[s.cart + 1] ? 'Not enough gold' : 'Already the biggest cart');
          } else if (buyStall(s)) say(`Stall bought: +◆${STALL.income} every morning`);
          else say(s.stall ? 'You already own a stall' : 'Not enough gold');
          ctx.onScore(s.gold);
          status();
          if (!loop.running) render();
          return;
        }
        const i = Math.floor((y - ROW.y) / ROW.h);
        if (i < 0 || i >= GOODS.length || x < BX) return;
        const ry = y - (ROW.y + i * ROW.h);
        const right = x >= BX + BTN.w + BTN.gap / 2;
        if (ry < 38) trade(i, right ? 'buy' : 'sell');
        else trade(i, right ? 'max' : 'all');
        return;
      }
      if (action.type === 'direction' && action.pressed) {
        keyboard = true;
        if (action.dir === 'up') cursor = (cursor + GOODS.length - 1) % GOODS.length;
        else if (action.dir === 'down') cursor = (cursor + 1) % GOODS.length;
        else trade(cursor, action.dir === 'right' ? 'buy' : 'sell');
        if (!loop.running) render();
        return;
      }
      if (action.type === 'primary') return advance();
      if (action.type === 'digit') {
        keyboard = true;
        if (action.value === 0) trade(cursor, 'all');
        else if (action.value === 5) trade(cursor, 'max');
      }
    },
    dispose: () => loop.stop(),
  };
}
