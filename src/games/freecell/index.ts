import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { palette, prepareContext, roundRectPath } from '../shared/canvas';
import { createRng } from '../shared/math';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { SUIT_GLYPHS, drawCardFace, drawCardSlot, drawFelt } from '../shared/cards';
import { autoStep, bestMove, canMove, deal, isRun, isStuck, move, undo, type Card, type Dst, type FreeState, type Src } from './logic';
import { STRINGS } from './strings';

export const W = 360;
export const H = 640;
const CW = 40;
const CH = 56;
const GAP = (W - 8 * CW) / 9;
const TOP_Y = 10;
const TAB_Y = 84;
const UP_STEP = 22;
const UNDO = { x: W / 2 - 52, y: H - 44, w: 104, h: 32 };

const colX = (i: number) => GAP + i * (CW + GAP);
const inRect = (x: number, y: number, r: { x: number; y: number; w: number; h: number }) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

export default function createFreeCell(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const rng = createRng();
  const cellCount = () => (ctx.variant() === '2' ? 2 : ctx.variant() === '3' ? 3 : 4);
  let s: FreeState = deal(rng, cellCount());
  const shown = new Map<number, { x: number; y: number }>();
  let drag: { src: Src; cards: Card[]; x0: number; y0: number; dx: number; dy: number; x: number; y: number; moving: boolean } | null = null;
  let shake: { id: number; t: number } | null = null;
  let autoT = 0;
  let endT = -1;
  let endText = '';
  /** No moves left: the player can undo, or tap the banner to finish. */
  let stuck = false;
  const BANNER = { x: 24, y: H / 2 - 44, w: W - 48, h: 80 };
  let cursor = 0;
  let keyboard = false;

  const status = () => ctx.onStatus?.(S.status(cellCount(), s.moves));

  const layout = (): { card: Card; x: number; y: number }[] => {
    const out: { card: Card; x: number; y: number }[] = [];
    s.found.forEach((pile, suit) => pile.forEach((c) => out.push({ card: c, x: colX(4 + suit), y: TOP_Y })));
    s.cells.forEach((c, i) => c && out.push({ card: c, x: colX(i), y: TOP_Y }));
    s.tab.forEach((col, ci) => {
      const room = UNDO.y - 8 - TAB_Y - CH;
      const step = col.length > 1 ? Math.min(UP_STEP, room / (col.length - 1)) : UP_STEP;
      col.forEach((c, i) => out.push({ card: c, x: colX(ci), y: TAB_Y + i * step }));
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

  const doMove = (src: Src, dst: Dst | null): boolean => {
    if (!dst || !move(s, src, dst)) return false;
    beep(ctx.settings.sound, dst.kind === 'found' ? 740 : dst.kind === 'cell' ? 420 : 520, 35, 'triangle');
    autoT = -0.15;
    changed();
    return true;
  };

  const tapMove = (src: Src) => {
    if (!doMove(src, bestMove(s, src))) {
      const card = src.kind === 'cell' ? s.cells[src.i] : s.tab[src.col]![src.index];
      if (card) shake = { id: card.id, t: 0 };
      beep(ctx.settings.sound, 150, 50, 'triangle');
    }
  };

  const doUndo = () => {
    if (endT < 0 && undo(s)) {
      beep(ctx.settings.sound, 260, 40, 'triangle');
      ctx.onScore(s.score);
      status();
      stuck = isStuck(s);
    }
  };

  /** Keyboard: cursor 0–3 free cells, 4–11 columns. */
  const keyMove = () => {
    if (cursor < 4) {
      if (cursor < s.cells.length && s.cells[cursor]) tapMove({ kind: 'cell', i: cursor });
      return;
    }
    const ci = cursor - 4;
    const col = s.tab[ci]!;
    if (!col.length) return;
    for (let i = 0; i < col.length; i++) {
      if (!isRun(col, i)) continue;
      const src: Src = { kind: 'tab', col: ci, index: i };
      const dst = bestMove(s, src);
      if (dst && !(dst.kind === 'cell' && i < col.length - 1)) return void doMove(src, dst);
    }
    tapMove({ kind: 'tab', col: ci, index: col.length - 1 });
  };

  const update = (dt: number) => {
    const k = Math.min(1, dt * (ctx.settings.reducedMotion ? 60 : 16));
    for (const { card, x, y } of layout()) {
      const p = shown.get(card.id);
      if (!p) shown.set(card.id, { x: W / 2 - CW / 2, y: H });
      else {
        p.x += (x - p.x) * k;
        p.y += (y - p.y) * k;
      }
    }
    if (shake) {
      shake.t += dt;
      if (shake.t > 0.3) shake = null;
    }
    if (endT >= 0) {
      endT += dt;
      if (endT > 1.6) {
        endT = -1;
        loop.stop();
        render();
        ctx.onShareText?.(S.share(cellCount(), s.found.flat().length, s.moves, s.won));
        ctx.onGameOver(s.score);
      }
      return;
    }
    if (!drag) {
      autoT += dt;
      if (autoT > 0.1) {
        autoT = 0;
        if (autoStep(s)) {
          beep(ctx.settings.sound, 600 + s.found.flat().length * 6, 30, 'triangle');
          changed();
        }
      }
    }
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    drawFelt(g, W, H);

    for (let i = 0; i < 4; i++) {
      if (i < s.cells.length) drawCardSlot(g, colX(i), TOP_Y, CW, CH);
      else {
        g.fillStyle = 'rgba(2,6,23,0.35)';
        roundRectPath(g, colX(i), TOP_Y, CW, CH, 4);
        g.fill();
      }
    }
    for (let suit = 0; suit < 4; suit++) drawCardSlot(g, colX(4 + suit), TOP_Y, CW, CH, SUIT_GLYPHS[suit]);
    for (let c = 0; c < 8; c++) drawCardSlot(g, colX(c), TAB_Y, CW, CH);

    const dragging = new Set(drag?.moving ? drag.cards.map((c) => c.id) : []);
    const items = layout();
    const moving: typeof items = [];
    const drawItem = ({ card }: { card: Card }) => {
      const p = shown.get(card.id) ?? { x: W / 2, y: H };
      let x = p.x;
      if (shake?.id === card.id) x += Math.sin(shake.t * 60) * 4 * (1 - shake.t / 0.3);
      drawCardFace(g, card, x, p.y, CW, CH);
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
      if (cursor < 4) roundRectPath(g, colX(cursor) - 2, TOP_Y - 2, CW + 4, CH + 4, 6);
      else {
        const col = s.tab[cursor - 4]!;
        const top = col.length ? items.find((it) => it.card === col[col.length - 1]) : null;
        roundRectPath(g, colX(cursor - 4) - 2, (top?.y ?? TAB_Y) - 2, CW + 4, CH + 4, 6);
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
    g.textBaseline = 'middle';
    g.fillText(S.undo, W / 2, UNDO.y + UNDO.h / 2 + 1);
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
    s = deal(rng, cellCount());
    shown.clear();
    drag = null;
    endT = -1;
    endText = '';
    stuck = false;
    autoT = 0;
    ctx.onScore(0);
    status();
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    (window as unknown as { __freecell?: () => FreeState }).__freecell = () => s;
  }

  const hitSrc = (x: number, y: number): Src | null => {
    for (let i = 0; i < s.cells.length; i++) if (s.cells[i] && inRect(x, y, { x: colX(i), y: TOP_Y, w: CW, h: CH })) return { kind: 'cell', i };
    const items = layout();
    for (let ci = 0; ci < 8; ci++) {
      const col = s.tab[ci]!;
      for (let i = col.length - 1; i >= 0; i--) {
        const it = items.find((t) => t.card === col[i]);
        if (it && inRect(x, y, { x: it.x - GAP / 2, y: it.y, w: CW + GAP, h: CH })) return { kind: 'tab', col: ci, index: i };
      }
    }
    return null;
  };

  const dropAt = (x: number, y: number): Dst | null => {
    const slot = Math.max(0, Math.min(7, Math.floor((x - GAP / 2) / (CW + GAP))));
    if (y < TAB_Y - 6) {
      if (slot >= 4) return { kind: 'found' };
      return slot < s.cells.length ? { kind: 'cell', i: slot } : null;
    }
    return { kind: 'tab', col: slot };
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
          const h = hitSrc(x, y);
          if (!h) return;
          if (h.kind === 'tab' && !isRun(s.tab[h.col]!, h.index)) {
            shake = { id: s.tab[h.col]![h.index]!.id, t: 0 };
            beep(ctx.settings.sound, 150, 40, 'triangle');
            return;
          }
          const cards = h.kind === 'cell' ? [s.cells[h.i]!] : s.tab[h.col]!.slice(h.index);
          const p = shown.get(cards[0]!.id) ?? { x, y };
          drag = { src: h, cards, x0: x, y0: y, dx: x - p.x, dy: y - p.y, x, y, moving: false };
          return;
        }
        if (!drag) return;
        drag.x = x;
        drag.y = y;
        if (Math.hypot(x - drag.x0, y - drag.y0) > 7) drag.moving = true;
        if (action.phase === 'up') {
          const d = drag;
          drag = null;
          if (!d.moving) return tapMove(d.src);
          const dst = dropAt(x - d.dx + CW / 2, y - d.dy + CH / 2);
          if (dst && canMove(s, d.src, dst)) doMove(d.src, dst);
          else beep(ctx.settings.sound, 150, 40, 'triangle');
        }
        return;
      }
      if (action.type === 'direction') {
        if (!action.pressed) return;
        keyboard = true;
        if (action.dir === 'left') cursor = (cursor + 11) % 12;
        else if (action.dir === 'right') cursor = (cursor + 1) % 12;
        else if (action.dir === 'up') doUndo();
        else if (cursor >= 4) {
          // Down: send the column's top card to a free cell.
          const col = s.tab[cursor - 4]!;
          const i = s.cells.findIndex((c) => !c);
          if (col.length && i >= 0) doMove({ kind: 'tab', col: cursor - 4, index: col.length - 1 }, { kind: 'cell', i });
        }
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
