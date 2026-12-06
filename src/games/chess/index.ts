import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { palette, prepareContext } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { createRng } from '../shared/math';
import { toOpponent } from '../shared/opponent';
import { createTapper, drawButton, hit, type Btn } from '../shared/ui';
import {
  BISHOP,
  BLACK,
  DRAW_POINTS,
  KNIGHT,
  QUEEN,
  ROOK,
  WHITE,
  bestMove,
  colorOf,
  inCheck,
  kingSquare,
  legalMoves,
  newPosition,
  notation,
  outcome,
  play,
  typeOf,
  winPoints,
  type Color,
  type Move,
  type Outcome,
  type Position,
} from './logic';
import { STRINGS } from './strings';

export const W = 360;
export const H = 520;
const CELL = 42;
const BX = (W - 8 * CELL) / 2;
const BY = 80;
const SLIDE = 0.18;
// Solid glyphs give each piece's silhouette; outline glyphs draw White's
// details on top. FE0E asks for text glyphs rather than emoji.
const SOLID = ['', '♟\uFE0E', '♞\uFE0E', '♝\uFE0E', '♜\uFE0E', '♛\uFE0E', '♚\uFE0E'];
const OUTLINE = ['', '♙\uFE0E', '♘\uFE0E', '♗\uFE0E', '♖\uFE0E', '♕\uFE0E', '♔\uFE0E'];
const PROMOS = [QUEEN, ROOK, BISHOP, KNIGHT];

const center = (i: number) => ({ x: BX + (i & 7) * CELL + CELL / 2, y: BY + (i >> 3) * CELL + CELL / 2 });

function drawPiece(g: CanvasRenderingContext2D, x: number, y: number, piece: number, size = CELL * 0.84) {
  const white = colorOf(piece) === WHITE;
  const t = typeOf(piece);
  g.font = `${Math.round(size)}px "Segoe UI Symbol", "Noto Sans Symbols2", "DejaVu Sans", "Apple Symbols", serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  const yy = y + size * 0.04;
  if (white) {
    // A white silhouette with a dark halo, then the outline glyph's details.
    g.lineWidth = Math.max(2, size * 0.08);
    g.strokeStyle = '#1f2937';
    g.strokeText(SOLID[t]!, x, yy);
    g.fillStyle = '#ffffff';
    g.fillText(SOLID[t]!, x, yy);
    g.fillStyle = '#1f2937';
    g.fillText(OUTLINE[t]!, x, yy);
  } else {
    g.lineWidth = Math.max(1, size * 0.03);
    g.strokeStyle = '#e5e7eb';
    g.strokeText(SOLID[t]!, x, yy);
    g.fillStyle = '#111827';
    g.fillText(SOLID[t]!, x, yy);
  }
  g.textBaseline = 'alphabetic';
}

export default function createChess(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const rng = createRng();
  let opp = toOpponent(ctx.variant());
  let p: Position = newPosition();
  let moves: Move[] = legalMoves(p);
  let sel = -1;
  let cursor = 52;
  let keyboard = false;
  /** Waiting for a promotion choice for these moves (one per piece). */
  let promo: Move[] | null = null;
  let promoFocus = 0;
  let anim: { move: Move; piece: number; t: number } | null = null;
  let last: Move | null = null;
  let lastText = '';
  let think = -1;
  let result: Outcome = { over: false };
  let endT = -1;
  let score = 0;
  const captured: Record<Color, number[]> = { [WHITE]: [], [BLACK]: [] } as Record<Color, number[]>;
  const tapper = createTapper(14);

  const human = (c: Color) => !opp.vsCpu || c === WHITE;
  const status = () => ctx.onStatus?.(lastText ? S.lastMove(lastText) : opp.vsCpu ? S.vsCpu : S.versus);
  const promoBtns = (): Btn[] => PROMOS.map((_, k) => ({ x: W / 2 - 2 * 62 + k * 62 + 3, y: BY + 4 * CELL - 30, w: 56, h: 60 }));

  const commit = (m: Move) => {
    lastText = notation(p, m);
    anim = { move: m, piece: p.cells[m.from]!, t: ctx.settings.reducedMotion ? SLIDE : 0 };
    sel = -1;
    promo = null;
  };

  const finish = () => {
    const m = anim!.move;
    anim = null;
    if (m.captured) captured[colorOf(m.captured)].push(m.captured);
    play(p, m);
    last = m;
    moves = legalMoves(p);
    result = outcome(p);
    status();
    const check = inCheck(p);
    beep(ctx.settings.sound, m.captured ? 520 : 340, m.captured ? 70 : 40, m.captured ? 'square' : 'triangle', 0.04);
    if (check) haptic(ctx.settings.vibration, 30);
    if (result.over) {
      const w = result.winner;
      if (opp.vsCpu) score = w === WHITE ? winPoints(p, WHITE, opp.level) : w === null ? DRAW_POINTS : 0;
      ctx.onScore(score);
      const good = !opp.vsCpu || w !== BLACK;
      beep(ctx.settings.sound, good ? 988 : 180, 300, good ? 'triangle' : 'sawtooth', 0.045);
      if (good) haptic(ctx.settings.vibration, [20, 40, 20, 40, 40]);
      endT = 0;
      return;
    }
    if (!human(p.turn)) think = 0;
  };

  const tapSquare = (i: number) => {
    if (!ready()) return;
    const piece = p.cells[i]!;
    if (sel >= 0) {
      const options = moves.filter((m) => m.from === sel && m.to === i);
      if (options.length > 1) {
        promo = options;
        promoFocus = 0;
        return;
      }
      if (options.length === 1) return commit(options[0]!);
    }
    if (piece && colorOf(piece) === p.turn && moves.some((m) => m.from === i)) {
      sel = sel === i ? -1 : i;
      beep(ctx.settings.sound, 480, 20, 'square', 0.02);
    } else sel = -1;
  };

  const update = (dt: number) => {
    if (anim) {
      anim.t += dt;
      if (anim.t >= SLIDE) finish();
      return;
    }
    if (think >= 0) {
      think += dt;
      // Wait a frame after showing "Thinking…" before the search runs.
      if (think > 0.45) {
        think = -1;
        const m = bestMove(p, opp.level, rng);
        if (m) commit(m);
      }
    }
    if (endT >= 0) {
      endT += dt;
      if (endT > 2.4) {
        endT = -1;
        loop.stop();
        render();
        ctx.onShareText?.(S.share(resultText(), opp.vsCpu));
        ctx.onGameOver(score);
      }
    }
  };

  const resultText = () => {
    if (!result.over) return '';
    const why = S.reasons[result.reason];
    if (result.winner === null) return `${S.draw} · ${why}`;
    if (opp.vsCpu) return `${result.winner === WHITE ? S.youWin : S.cpuWins} · ${why}`;
    return `${S.sideWins(result.winner)} · ${why}`;
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    g.fillStyle = palette.bg;
    g.fillRect(0, 0, W, H);

    // Turn line and captured pieces.
    g.textAlign = 'center';
    g.font = '700 15px system-ui, sans-serif';
    let line = resultText();
    if (!line) {
      if (think >= 0 || (opp.vsCpu && p.turn === BLACK)) line = S.thinking;
      else line = opp.vsCpu ? S.yourTurn : S.sideTurn(p.turn);
      if (inCheck(p)) line += ` · ${S.check}`;
    }
    g.fillStyle = result.over ? palette.amber : inCheck(p) ? palette.red : palette.text;
    g.fillText(line, W / 2, 22);
    for (const c of [BLACK, WHITE] as Color[]) {
      const list = captured[c];
      const y = c === BLACK ? 50 : BY + 8 * CELL + 22;
      list.forEach((x, k) => drawPiece(g, BX + 10 + k * 15, y, x, 20));
    }

    // Board.
    const kingInCheck = inCheck(p) ? kingSquare(p.cells, p.turn) : -1;
    for (let i = 0; i < 64; i++) {
      const r = i >> 3;
      const c = i & 7;
      g.fillStyle = (r + c) % 2 ? '#7a9a5c' : '#e9edd0';
      if (last && (i === last.from || i === last.to)) g.fillStyle = (r + c) % 2 ? '#b8b04a' : '#f2ea8a';
      if (i === sel) g.fillStyle = '#5eead4';
      if (i === kingInCheck) g.fillStyle = '#f87171';
      g.fillRect(BX + c * CELL, BY + r * CELL, CELL, CELL);
    }
    // Coordinates.
    g.font = '600 9px ui-monospace, Menlo, monospace';
    for (let k = 0; k < 8; k++) {
      g.fillStyle = k % 2 ? '#e9edd0' : '#7a9a5c';
      g.textAlign = 'left';
      g.fillText('abcdefgh'[k]!, BX + k * CELL + 2, BY + 8 * CELL - 3);
      g.fillStyle = k % 2 ? '#7a9a5c' : '#e9edd0';
      g.textAlign = 'right';
      g.fillText(String(8 - k), BX + 8 * CELL - 2, BY + k * CELL + 10);
    }
    for (let i = 0; i < 64; i++) {
      const piece = p.cells[i]!;
      if (!piece || (anim && i === anim.move.from)) continue;
      if (anim && i === anim.move.to && anim.move.captured) {
        g.globalAlpha = 1 - anim.t / SLIDE;
      }
      const { x, y } = center(i);
      drawPiece(g, x, y, piece);
      g.globalAlpha = 1;
    }
    // Where the selected piece can go.
    if (sel >= 0)
      for (const m of moves)
        if (m.from === sel) {
          const { x, y } = center(m.to);
          g.fillStyle = 'rgba(15,23,42,0.35)';
          g.beginPath();
          if (p.cells[m.to] || m.ep) {
            g.lineWidth = 4;
            g.strokeStyle = 'rgba(15,23,42,0.45)';
            g.arc(x, y, CELL * 0.44, 0, Math.PI * 2);
            g.stroke();
          } else {
            g.arc(x, y, CELL * 0.14, 0, Math.PI * 2);
            g.fill();
          }
        }
    if (anim) {
      const a = center(anim.move.from);
      const z = center(anim.move.to);
      const f = Math.min(1, anim.t / SLIDE);
      const e = f * (2 - f);
      drawPiece(g, a.x + (z.x - a.x) * e, a.y + (z.y - a.y) * e, anim.piece);
    }
    if (keyboard && !result.over && !promo) {
      g.strokeStyle = palette.amber;
      g.lineWidth = 3;
      g.strokeRect(BX + (cursor & 7) * CELL + 2, BY + (cursor >> 3) * CELL + 2, CELL - 4, CELL - 4);
    }

    // Promotion choice.
    if (promo) {
      g.fillStyle = 'rgba(11,21,48,0.75)';
      g.fillRect(BX, BY, 8 * CELL, 8 * CELL);
      g.fillStyle = palette.text;
      g.font = '700 15px system-ui, sans-serif';
      g.textAlign = 'center';
      g.fillText(S.promote, W / 2, BY + 4 * CELL - 44);
      promoBtns().forEach((bt, k) => {
        drawButton(g, bt, '', { focus: keyboard && promoFocus === k, key: String(k + 1) });
        drawPiece(g, bt.x + bt.w / 2, bt.y + bt.h / 2, PROMOS[k]! | p.turn, 40);
      });
    }

    g.fillStyle = palette.muted;
    g.font = '13px system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText(opp.vsCpu ? S.legend : S.legend2p, W / 2, H - 22);
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    opp = toOpponent(ctx.variant());
    p = newPosition();
    moves = legalMoves(p);
    sel = -1;
    promo = null;
    anim = null;
    last = null;
    lastText = '';
    think = -1;
    result = { over: false };
    endT = -1;
    score = 0;
    captured[WHITE] = [];
    captured[BLACK] = [];
    cursor = 52;
    tapper.cancel();
    ctx.onScore(0);
    status();
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    (window as unknown as { __chess?: () => Position }).__chess = () => p;
  }

  function ready() {
    return !result.over && !anim && think < 0 && endT < 0 && human(p.turn);
  }

  return {
    start: () => loop.start(),
    pause() {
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
        keyboard = false;
        const { x, y } = tap.down;
        if (promo) {
          const k = promoBtns().findIndex((bt) => hit(bt, x, y));
          if (k >= 0) commit(promo.find((m) => m.promo === PROMOS[k])!);
          else promo = null;
          return;
        }
        const c = Math.floor((x - BX) / CELL);
        const r = Math.floor((y - BY) / CELL);
        if (c < 0 || c > 7 || r < 0 || r > 7) return;
        cursor = r * 8 + c;
        tapSquare(cursor);
        return;
      }
      if (promo) {
        if (a.type === 'direction' && a.pressed && (a.dir === 'left' || a.dir === 'right')) {
          keyboard = true;
          promoFocus = (promoFocus + (a.dir === 'left' ? 3 : 1)) % 4;
        } else if (a.type === 'primary') commit(promo.find((m) => m.promo === PROMOS[promoFocus])!);
        else if (a.type === 'digit' && a.value >= 1 && a.value <= 4) commit(promo.find((m) => m.promo === PROMOS[a.value - 1])!);
        else if (a.type === 'digit' && a.value === 0) promo = null;
        return;
      }
      if (a.type === 'direction' && a.pressed) {
        keyboard = true;
        const d = { up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] }[a.dir];
        cursor = ((((cursor >> 3) + d[0]! + 8) % 8) << 3) | (((cursor & 7) + d[1]! + 8) % 8);
      } else if (a.type === 'primary') {
        if (keyboard) tapSquare(cursor);
        keyboard = true;
      } else if (a.type === 'digit' && a.value === 0) sel = -1;
    },
    dispose: () => loop.stop(),
  };
}

