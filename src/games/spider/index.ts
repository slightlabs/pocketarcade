import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { palette, prepareContext, roundRectPath } from '../shared/canvas';
import { createRng } from '../shared/math';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { drawCardBack, drawCardFace, drawCardSlot, drawFelt } from '../shared/cards';
import { bestMove, canDeal, canMove, deal, dealRow, isStuck, move, movable, undo, type SCard, type SpiderState, type Suits } from './logic';
import { STRINGS } from './strings';

export const W = 360;
export const H = 640;
const CW = 32;
const CH = 46;
const GAP = (W - 10 * CW) / 11;
const TOP_Y = 10;
const TAB_Y = 68;
const DOWN_STEP = 6;
const UP_STEP = 18;
const UNDO = { x: W / 2 - 52, y: H - 44, w: 104, h: 32 };
const STOCK_X = W - GAP - CW - 4 * 6;

const colX = (i: number) => GAP + i * (CW + GAP);
const inRect = (x: number, y: number, r: { x: number; y: number; w: number; h: number }) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

export default function createSpider(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const rng = createRng();
  const suits = (): Suits => (ctx.variant() === '4' ? 4 : ctx.variant() === '2' ? 2 : 1);
  let s: SpiderState = deal(rng, suits());
  const shown = new Map<number, { x: number; y: number }>();
  let drag: { from: number; index: number; cards: SCard[]; x0: number; y0: number; dx: number; dy: number; x: number; y: number; moving: boolean } | null = null;
  let shake: { id: number; t: number } | null = null;
  let flash = '';
  let flashT = 0;
  let endT = -1;
  let endText = '';
  /** No moves left: the player can undo, or tap the banner to finish. */
  let stuck = false;
  const BANNER = { x: 24, y: H / 2 - 44, w: W - 48, h: 80 };
  let cursor = 0;
  let keyboard = false;

  const status = () => ctx.onStatus?.(S.status(suits(), s.done.length));

  const layout = (): { card: SCard; x: number; y: number }[] => {
    const out: { card: SCard; x: number; y: number }[] = [];
    const deals = Math.ceil(s.stock.length / 10);
    s.stock.forEach((c, i) => out.push({ card: c, x: STOCK_X + Math.min(deals - 1, Math.floor(i / 10)) * 6, y: TOP_Y }));
    s.tab.forEach((col, ci) => {
      const downs = col.filter((c) => !c.up).length;
      const ups = col.length - downs;
      const room = UNDO.y - 8 - TAB_Y - CH - downs * DOWN_STEP;
      const step = ups > 1 ? Math.min(UP_STEP, room / (ups - 1)) : UP_STEP;
      let y = TAB_Y;
      col.forEach((c) => {
        out.push({ card: c, x: colX(ci), y });
        y += c.up ? step : DOWN_STEP;
      });
    });
    return out;
  };

  const changed = () => {
    ctx.onScore(s.score);
    status();
    if (s.won) {
      endT = 0;
      endText = S.win;
      beep(ctx.settings.sound, 880, 300, 'triangle');
      haptic(ctx.settings.vibration, [20, 40, 20, 40, 40]);
    }
    stuck = isStuck(s);
  };

  const doMove = (from: number, index: number, to: number | null): boolean => {
    if (to === null) return false;
    const before = s.done.length;
    if (!move(s, from, index, to)) return false;
    if (s.done.length > before) {
      beep(ctx.settings.sound, 660, 80, 'triangle');
      setTimeout(() => beep(ctx.settings.sound, 990, 120, 'triangle'), 90);
    } else beep(ctx.settings.sound, 520, 35, 'triangle');
    changed();
    return true;
  };

  const doDeal = () => {
    if (!s.stock.length) return;
    if (!canDeal(s)) {
      flash = S.fillFirst;
      flashT = 1.6;
      beep(ctx.settings.sound, 150, 60, 'triangle');
      return;
    }
    dealRow(s);
    beep(ctx.settings.sound, 300, 40, 'square');
    changed();
  };

  const doUndo = () => {
    if (endT < 0 && undo(s)) {
      beep(ctx.settings.sound, 260, 40, 'triangle');
      ctx.onScore(s.score);
      status();
      stuck = isStuck(s);
    }
  };

  const tapMove = (from: number, index: number) => {
    if (!doMove(from, index, bestMove(s, from, index))) {
      shake = { id: s.tab[from]![index]!.id, t: 0 };
      beep(ctx.settings.sound, 150, 50, 'triangle');
    }
  };

  const keyMove = () => {
    if (cursor === 10) return doDeal();
    const col = s.tab[cursor]!;
    for (let i = 0; i < col.length; i++) {
      if (!movable(col, i)) continue;
      const to = bestMove(s, cursor, i);
      if (to !== null) return void doMove(cursor, i, to);
    }
    if (col.length) tapMove(cursor, col.length - 1);
  };

  const update = (dt: number) => {
    const k = Math.min(1, dt * (ctx.settings.reducedMotion ? 60 : 16));
    for (const { card, x, y } of layout()) {
      const p = shown.get(card.id);
      if (!p) shown.set(card.id, { x: STOCK_X, y: TOP_Y });
      else {
        p.x += (x - p.x) * k;
        p.y += (y - p.y) * k;
      }
    }
    if (shake) {
      shake.t += dt;
      if (shake.t > 0.3) shake = null;
    }
    if (flashT > 0) flashT -= dt;
    if (endT >= 0) {
      endT += dt;
      if (endT > 1.6) {
        endT = -1;
        loop.stop();
        render();
        ctx.onShareText?.(S.share(suits(), s.done.length, s.score));
        ctx.onGameOver(s.score);
      }
    }
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    drawFelt(g, W, H);

    // Finished runs (top left) and stock (top right).
    s.done.forEach((suit, i) => drawCardFace(g, { suit, rank: 13 }, GAP + i * 12, TOP_Y, CW, CH));
    if (!s.done.length) drawCardSlot(g, GAP, TOP_Y, CW, CH);
    if (!s.stock.length) drawCardSlot(g, W - GAP - CW, TOP_Y, CW, CH);
    g.fillStyle = 'rgba(230,237,247,0.7)';
    g.font = '600 12px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(S.runs(s.done.length), W / 2, TOP_Y + CH / 2);
    for (let c = 0; c < 10; c++) drawCardSlot(g, colX(c), TAB_Y, CW, CH);

    const dragging = new Set(drag?.moving ? drag.cards.map((c) => c.id) : []);
    const items = layout();
    const moving: typeof items = [];
    const drawItem = ({ card }: { card: SCard }) => {
      const p = shown.get(card.id) ?? { x: STOCK_X, y: TOP_Y };
      let x = p.x;
      if (shake?.id === card.id) x += Math.sin(shake.t * 60) * 4 * (1 - shake.t / 0.3);
      if (card.up) drawCardFace(g, card, x, p.y, CW, CH);
      else drawCardBack(g, x, p.y, CW, CH);
    };
    for (const it of items) {
      if (dragging.has(it.card.id)) continue;
      const p = shown.get(it.card.id);
      if (p && Math.hypot(p.x - it.x, p.y - it.y) > 3) moving.push(it);
      else drawItem(it);
    }
    moving.forEach(drawItem);
    if (drag?.moving) {
      g.shadowColor = 'rgba(0,0,0,0.45)';
      g.shadowBlur = 12;
      g.shadowOffsetY = 6;
      drag.cards.forEach((c, i) => {
        const x = drag!.x - drag!.dx;
        const y = drag!.y - drag!.dy + i * UP_STEP;
        drawCardFace(g, c, x, y, CW, CH);
        shown.set(c.id, { x, y });
      });
      g.shadowColor = 'transparent';
      g.shadowBlur = 0;
      g.shadowOffsetY = 0;
    }

    if (keyboard) {
      g.strokeStyle = palette.amber;
      g.lineWidth = 3;
      if (cursor === 10) roundRectPath(g, STOCK_X - 2, TOP_Y - 2, W - GAP - STOCK_X + 4, CH + 4, 6);
      else {
        const col = s.tab[cursor]!;
        const top = col.length ? items.find((it) => it.card === col[col.length - 1]) : null;
        roundRectPath(g, colX(cursor) - 2, (top?.y ?? TAB_Y) - 2, CW + 4, CH + 4, 6);
      }
      g.stroke();
    }

    const can = s.history.length > 0 && !s.won && endT < 0;
    g.fillStyle = can ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.05)';
    roundRectPath(g, UNDO.x, UNDO.y, UNDO.w, UNDO.h, 16);
    g.fill();
    g.fillStyle = can ? palette.text : 'rgba(230,237,247,0.35)';
    g.font = '600 15px system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText(S.undo, W / 2, UNDO.y + UNDO.h / 2 + 1);

    if (flashT > 0) {
      g.fillStyle = `rgba(2,6,23,${Math.min(0.75, flashT)})`;
      roundRectPath(g, 30, UNDO.y - 46, W - 60, 34, 10);
      g.fill();
      g.fillStyle = palette.amber;
      g.font = '600 14px system-ui, sans-serif';
      g.fillText(flash, W / 2, UNDO.y - 29);
    }
    g.textBaseline = 'alphabetic';

    if (stuck && endT < 0) {
      g.fillStyle = 'rgba(2,6,23,0.8)';
      roundRectPath(g, BANNER.x, BANNER.y, BANNER.w, BANNER.h, 14);
      g.fill();
      g.strokeStyle = palette.amber;
      g.lineWidth = 2;
      g.stroke();
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = palette.amber;
      g.font = '800 20px system-ui, sans-serif';
      g.fillText(S.noMoves, W / 2, BANNER.y + 28);
      g.fillStyle = palette.text;
      g.font = '14px system-ui, sans-serif';
      g.fillText(S.stuckHelp, W / 2, BANNER.y + 56);
      g.textBaseline = 'alphabetic';
    }
    if (endT >= 0 || (endText && !loop.running)) {
      g.fillStyle = 'rgba(2,6,23,0.55)';
      g.fillRect(0, H / 2 - 50, W, 90);
      g.fillStyle = s.won ? palette.amber : palette.text;
      g.font = '800 30px ui-monospace, Menlo, monospace';
      g.textAlign = 'center';
      g.fillText(endText, W / 2, H / 2 + 6);
    }
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    s = deal(rng, suits());
    shown.clear();
    drag = null;
    endT = -1;
    endText = '';
    stuck = false;
    flashT = 0;
    ctx.onScore(s.score);
    status();
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    (window as unknown as { __spider?: () => SpiderState }).__spider = () => s;
  }

  const hitCard = (x: number, y: number): { from: number; index: number } | 'stock' | null => {
    if (s.stock.length && inRect(x, y, { x: STOCK_X, y: TOP_Y, w: W - GAP - STOCK_X, h: CH })) return 'stock';
    const items = layout();
    for (let ci = 0; ci < 10; ci++) {
      const col = s.tab[ci]!;
      for (let i = col.length - 1; i >= 0; i--) {
        const it = items.find((t) => t.card === col[i]);
        if (it && inRect(x, y, { x: it.x - GAP / 2, y: it.y, w: CW + GAP, h: CH })) return col[i]!.up ? { from: ci, index: i } : null;
      }
    }
    return null;
  };

  return {
    start: () => loop.start(),
    pause() {
      drag = null;
      loop.stop();
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(action: InputAction) {
      if (endT >= 0 || s.won) return;
      if (action.type === 'pointer') {
        const { x, y } = action;
        if (action.phase === 'down') {
          keyboard = false;
          if (inRect(x, y, UNDO)) return doUndo();
          if (stuck && inRect(x, y, BANNER)) {
            stuck = false;
            endT = 0;
            endText = S.noMoves;
            return;
          }
          const h = hitCard(x, y);
          if (h === 'stock') return doDeal();
          if (!h) return;
          if (!movable(s.tab[h.from]!, h.index)) {
            shake = { id: s.tab[h.from]![h.index]!.id, t: 0 };
            beep(ctx.settings.sound, 150, 40, 'triangle');
            return;
          }
          const cards = s.tab[h.from]!.slice(h.index);
          const p = shown.get(cards[0]!.id) ?? { x, y };
          drag = { ...h, cards, x0: x, y0: y, dx: x - p.x, dy: y - p.y, x, y, moving: false };
          return;
        }
        if (!drag) return;
        drag.x = x;
        drag.y = y;
        if (Math.hypot(x - drag.x0, y - drag.y0) > 7) drag.moving = true;
        if (action.phase === 'up') {
          const d = drag;
          drag = null;
          if (!d.moving) return tapMove(d.from, d.index);
          const cx = x - d.dx + CW / 2;
          const to = Math.max(0, Math.min(9, Math.floor((cx - GAP / 2) / (CW + GAP))));
          if (canMove(s, d.from, d.index, to)) doMove(d.from, d.index, to);
          else beep(ctx.settings.sound, 150, 40, 'triangle');
        }
        return;
      }
      if (action.type === 'direction') {
        if (!action.pressed) return;
        keyboard = true;
        if (action.dir === 'left') cursor = (cursor + 10) % 11;
        else if (action.dir === 'right') cursor = (cursor + 1) % 11;
        else if (action.dir === 'up') doUndo();
        else doDeal();
        return;
      }
      if (action.type === 'primary') {
        if (!keyboard) {
          keyboard = true;
          return;
        }
        keyMove();
      }
    },
    dispose: () => loop.stop(),
  };
}
