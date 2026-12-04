import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { palette, prepareContext, roundRectPath } from '../shared/canvas';
import { createRng } from '../shared/math';
import { beep, haptic } from '../shared/sound';
import {
  autoStep,
  bestMove,
  canAutoFinish,
  canMove,
  deal,
  drawStock,
  isRed,
  isStuck,
  move,
  undo,
  type Card,
  type Dst,
  type SolState,
  type Src,
} from './logic';
import { pickStrings } from '../shared/i18n';
import { STRINGS } from './strings';

export const W = 360;
export const H = 640;
const CW = 46;
const CH = 64;
const GAP = (W - 7 * CW) / 8;
const TOP_Y = 12;
const TAB_Y = 92;
const DOWN_STEP = 9;
const UP_STEP = 21;
const FAN = 13;
const UNDO = { x: W / 2 - 52, y: H - 44, w: 104, h: 32 };
const SUITS = ['♠︎', '♥︎', '♦︎', '♣︎'];
const RANKS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

const colX = (i: number) => GAP + i * (CW + GAP);
const key = (c: Card) => c.suit * 13 + c.rank;
const inRect = (x: number, y: number, r: { x: number; y: number; w: number; h: number }) =>
  x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

interface Spot {
  x: number;
  y: number;
}

function drawFace(g: CanvasRenderingContext2D, c: Card, x: number, y: number): void {
  g.fillStyle = '#f8fafc';
  roundRectPath(g, x, y, CW, CH, 5);
  g.fill();
  g.strokeStyle = '#94a3b8';
  g.lineWidth = 1;
  g.stroke();
  g.fillStyle = isRed(c) ? '#dc2626' : '#0f172a';
  g.textAlign = 'left';
  g.textBaseline = 'top';
  g.font = `800 ${c.rank === 10 ? 13 : 15}px system-ui, sans-serif`;
  g.fillText(RANKS[c.rank]!, x + 4, y + 4);
  g.font = '13px system-ui, sans-serif';
  g.textAlign = 'right';
  g.fillText(SUITS[c.suit]!, x + CW - 4, y + 5);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = c.rank > 10 ? '800 22px system-ui, sans-serif' : '26px system-ui, sans-serif';
  g.fillText(c.rank > 10 ? RANKS[c.rank]! : SUITS[c.suit]!, x + CW / 2, y + CH / 2 + 8);
  g.textBaseline = 'alphabetic';
}

function drawBack(g: CanvasRenderingContext2D, x: number, y: number): void {
  const grad = g.createLinearGradient(x, y, x + CW, y + CH);
  grad.addColorStop(0, '#0f766e');
  grad.addColorStop(1, '#1e3a8a');
  g.fillStyle = grad;
  roundRectPath(g, x, y, CW, CH, 5);
  g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.35)';
  g.lineWidth = 1;
  roundRectPath(g, x + 3.5, y + 3.5, CW - 7, CH - 7, 3);
  g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.18)';
  for (let yy = y + 10; yy < y + CH - 6; yy += 10)
    for (let xx = x + 9 + ((yy - y) % 20 ? 5 : 0); xx < x + CW - 6; xx += 10) {
      g.beginPath();
      g.moveTo(xx, yy - 3);
      g.lineTo(xx + 3, yy);
      g.lineTo(xx, yy + 3);
      g.lineTo(xx - 3, yy);
      g.fill();
    }
}

function drawSlot(g: CanvasRenderingContext2D, x: number, y: number, label = ''): void {
  g.strokeStyle = 'rgba(148,163,184,0.35)';
  g.lineWidth = 1.5;
  roundRectPath(g, x + 0.75, y + 0.75, CW - 1.5, CH - 1.5, 5);
  g.stroke();
  if (label) {
    g.fillStyle = 'rgba(148,163,184,0.35)';
    g.font = '22px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(label, x + CW / 2, y + CH / 2);
    g.textBaseline = 'alphabetic';
  }
}

export default function createSolitaire(ctx: GameContext): Game {
  const S = pickStrings(STRINGS, ctx.locale());
  const rng = createRng();
  const drawCount = () => (ctx.variant() === '3' ? 3 : 1);
  let s: SolState = deal(rng, drawCount());
  /** Where each card is drawn right now; eases towards its slot every frame. */
  const shown = new Map<number, Spot>();
  let drag: { src: Src; cards: Card[]; x0: number; y0: number; dx: number; dy: number; x: number; y: number; moving: boolean } | null =
    null;
  let shake: { key: number; t: number } | null = null;
  let autoT = 0;
  let endT = -1;
  let endText = '';
  let cursor = 2;
  let keyboard = false;

  const status = () => ctx.onStatus?.(S.status(s.moves, s.draw === 3));

  /** Target position of every card, plus draw order. */
  const layout = (): { card: Card; x: number; y: number }[] => {
    const out: { card: Card; x: number; y: number }[] = [];
    for (const c of s.stock) out.push({ card: c, x: colX(0), y: TOP_Y });
    const fanFrom = s.draw === 3 ? Math.max(0, s.waste.length - 3) : s.waste.length;
    s.waste.forEach((c, i) => out.push({ card: c, x: colX(1) + Math.max(0, i - fanFrom) * FAN, y: TOP_Y }));
    s.found.forEach((p, f) => p.forEach((c) => out.push({ card: c, x: colX(3 + f), y: TOP_Y })));
    s.tab.forEach((col, ci) => {
      const downs = col.filter((c) => !c.up).length;
      const ups = col.length - downs;
      // Squeeze long columns so they stay above the Undo button.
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
    } else if (!canAutoFinish(s) && isStuck(s)) {
      endT = 0;
      endText = S.noMoves;
    }
  };

  const tryMove = (src: Src, dst: Dst | null): boolean => {
    if (!dst || !move(s, src, dst)) return false;
    beep(ctx.settings.sound, dst.kind === 'found' ? 740 : 520, 40, 'triangle');
    changed();
    return true;
  };

  const update = (dt: number) => {
    const k = Math.min(1, dt * (ctx.settings.reducedMotion ? 60 : 16));
    for (const { card, x, y } of layout()) {
      const p = shown.get(key(card));
      if (!p) shown.set(key(card), { x: colX(0), y: TOP_Y });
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
        ctx.onGameOver(s.score);
      }
      return;
    }
    if (canAutoFinish(s)) {
      autoT += dt;
      if (autoT > 0.09) {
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
    const bg = g.createRadialGradient(W / 2, H * 0.4, 40, W / 2, H * 0.4, H * 0.8);
    bg.addColorStop(0, '#14532d');
    bg.addColorStop(1, '#052e16');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);

    drawSlot(g, colX(0), TOP_Y, s.stock.length ? '' : '↻');
    drawSlot(g, colX(1), TOP_Y);
    for (let f = 0; f < 4; f++) drawSlot(g, colX(3 + f), TOP_Y, 'A');
    for (let c = 0; c < 7; c++) drawSlot(g, colX(c), TAB_Y, 'K');

    const dragging = new Set(drag?.moving ? drag.cards.map(key) : []);
    const items = layout();
    const moving: typeof items = [];
    const drawItem = ({ card }: { card: Card }) => {
      const p = shown.get(key(card)) ?? { x: colX(0), y: TOP_Y };
      let x = p.x;
      if (shake?.key === key(card)) x += Math.sin(shake.t * 60) * 4 * (1 - shake.t / 0.3);
      if (card.up) drawFace(g, card, x, p.y);
      else drawBack(g, x, p.y);
    };
    for (const it of items) {
      if (dragging.has(key(it.card))) continue;
      const p = shown.get(key(it.card));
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
        drawFace(g, c, x, y);
        shown.set(key(c), { x, y });
      });
      g.shadowColor = 'transparent';
      g.shadowBlur = 0;
      g.shadowOffsetY = 0;
    }

    if (keyboard) {
      const x = cursor === 0 ? colX(0) : cursor === 1 ? colX(1) : colX(cursor - 2);
      const col = cursor >= 2 ? s.tab[cursor - 2]! : null;
      const top = col?.length ? items.find((it) => it.card === col[col.length - 1]) : null;
      const y = cursor < 2 ? TOP_Y : (top?.y ?? TAB_Y);
      g.strokeStyle = palette.amber;
      g.lineWidth = 3;
      roundRectPath(g, x - 2, y - 2, CW + 4 + (cursor === 1 && s.draw === 3 ? FAN * 2 : 0), CH + 4, 7);
      g.stroke();
    }

    // Undo button.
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

    if (endT >= 0 || (endText && !loop.running)) {
      g.fillStyle = 'rgba(2,6,23,0.55)';
      g.fillRect(0, H / 2 - 50, W, 90);
      g.fillStyle = s.won ? palette.amber : palette.text;
      g.font = '800 32px ui-monospace, Menlo, monospace';
      g.textAlign = 'center';
      g.fillText(endText, W / 2, H / 2 + 6);
    }
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    s = deal(rng, drawCount());
    shown.clear();
    drag = null;
    endT = -1;
    endText = '';
    autoT = 0;
    ctx.onScore(0);
    status();
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    // Dev-only hook for scripts and tests; stripped from production builds.
    (window as unknown as { __solState?: () => SolState }).__solState = () => s;
  }

  /** The card (as a move source) under a point, topmost first. */
  const hit = (x: number, y: number): Src | 'stock' | null => {
    if (inRect(x, y, { x: colX(0), y: TOP_Y, w: CW, h: CH })) return 'stock';
    const items = layout();
    if (s.waste.length) {
      const top = items.find((it) => it.card === s.waste[s.waste.length - 1]);
      if (top && inRect(x, y, { x: top.x, y: top.y, w: CW, h: CH })) return { kind: 'waste' };
    }
    for (let f = 0; f < 4; f++)
      if (s.found[f]!.length && inRect(x, y, { x: colX(3 + f), y: TOP_Y, w: CW, h: CH })) return { kind: 'found', f };
    for (let ci = 0; ci < 7; ci++) {
      const col = s.tab[ci]!;
      for (let i = col.length - 1; i >= 0; i--) {
        const it = items.find((t) => t.card === col[i]);
        if (it && inRect(x, y, { x: it.x, y: it.y, w: CW, h: CH })) return col[i]!.up ? { kind: 'tab', col: ci, index: i } : null;
      }
    }
    return null;
  };

  /** Where dragged cards would land, from the dragged card's centre. */
  const dropAt = (x: number, y: number): Dst | null => {
    const ci = Math.max(0, Math.min(6, Math.floor((x - GAP / 2) / (CW + GAP))));
    if (y < TAB_Y - 8) return ci >= 3 ? { kind: 'found', f: ci - 3 } : null;
    return { kind: 'tab', col: ci };
  };

  const doDraw = () => {
    if (drawStock(s)) {
      beep(ctx.settings.sound, 300, 30, 'square');
      changed();
    }
  };

  const doUndo = () => {
    if (endT < 0 && undo(s)) {
      beep(ctx.settings.sound, 260, 40, 'triangle');
      ctx.onScore(s.score);
      status();
    }
  };

  const tapMove = (src: Src) => {
    if (!tryMove(src, bestMove(s, src))) {
      const card = src.kind === 'waste' ? s.waste[s.waste.length - 1] : src.kind === 'found' ? s.found[src.f]!.at(-1) : s.tab[src.col]![src.index];
      if (card) shake = { key: key(card), t: 0 };
      beep(ctx.settings.sound, 150, 50, 'triangle');
    }
  };

  /** Keyboard: move the biggest useful run from a column, else its top card. */
  const keyMove = () => {
    if (cursor === 0) return doDraw();
    if (cursor === 1) return s.waste.length ? tapMove({ kind: 'waste' }) : undefined;
    const ci = cursor - 2;
    const col = s.tab[ci]!;
    if (!col.length) return;
    const first = col.findIndex((c) => c.up);
    for (let i = first; i < col.length; i++) {
      const src: Src = { kind: 'tab', col: ci, index: i };
      const dst = bestMove(s, src);
      if (dst) return void tryMove(src, dst);
    }
    tapMove({ kind: 'tab', col: ci, index: col.length - 1 });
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
          const h = hit(x, y);
          if (h === 'stock') return doDraw();
          if (!h) return;
          const cards =
            h.kind === 'waste' ? [s.waste.at(-1)!] : h.kind === 'found' ? [s.found[h.f]!.at(-1)!] : s.tab[h.col]!.slice(h.index);
          const p = shown.get(key(cards[0]!)) ?? { x, y };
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
          if (dst && canMove(s, d.src, dst)) tryMove(d.src, dst);
          else beep(ctx.settings.sound, 150, 40, 'triangle');
        }
        return;
      }
      if (action.type === 'direction') {
        if (!action.pressed) return;
        keyboard = true;
        if (action.dir === 'left') cursor = (cursor + 8) % 9;
        else if (action.dir === 'right') cursor = (cursor + 1) % 9;
        else if (action.dir === 'up') doUndo();
        else doDraw();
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
