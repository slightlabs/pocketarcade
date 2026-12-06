import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { palette, prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { createRng } from '../shared/math';
import { toOpponent } from '../shared/opponent';
import { DRAW_POINTS, LINES, bestMove, boardsWon, legalMoves, newBoard, play, winPoints, type Board, type Player } from './logic';
import { STRINGS } from './strings';

export const W = 360;
export const H = 480;
const SMALL = 108;
const GAP = 6;
const CELL = SMALL / 3;
const BX = (W - (3 * SMALL + 2 * GAP)) / 2;
const BY = 74;
const POP = 0.18;

const COLOR: Record<Player, string> = { 1: '#fb7185', 2: '#2dd4bf' };

/** Grid row/col (0–8) of cell index board*9+cell, and back. */
const toRC = (i: number) => {
  const s = Math.floor(i / 9);
  const c = i % 9;
  return { r: Math.floor(s / 3) * 3 + Math.floor(c / 3), c: (s % 3) * 3 + (c % 3) };
};
const fromRC = (r: number, c: number) => (Math.floor(r / 3) * 3 + Math.floor(c / 3)) * 9 + (r % 3) * 3 + (c % 3);
const cellXY = (r: number, c: number) => ({ x: BX + c * CELL + Math.floor(c / 3) * GAP, y: BY + r * CELL + Math.floor(r / 3) * GAP });
const smallXY = (s: number) => ({ x: BX + (s % 3) * (SMALL + GAP), y: BY + Math.floor(s / 3) * (SMALL + GAP) });

function mark(g: CanvasRenderingContext2D, p: Player, cx: number, cy: number, size: number, width: number, t = 1) {
  g.strokeStyle = COLOR[p];
  g.lineWidth = width;
  g.lineCap = 'round';
  const h = (size / 2) * Math.min(1, 0.4 + 0.6 * t);
  g.beginPath();
  if (p === 1) {
    g.moveTo(cx - h, cy - h);
    g.lineTo(cx + h, cy + h);
    g.moveTo(cx + h, cy - h);
    g.lineTo(cx - h, cy + h);
  } else g.arc(cx, cy, h, 0, Math.PI * 2);
  g.stroke();
}

export default function createUltimateTtt(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const rng = createRng();
  let opp = toOpponent(ctx.variant());
  let b: Board = newBoard();
  let moves: number[] = legalMoves(b);
  let cursor = fromRC(4, 4);
  let keyboard = false;
  let think = -1;
  let pop = 0;
  let endT = -1;
  let score = 0;

  const human = (p: Player) => !opp.vsCpu || p === 1;
  const ready = () => !b.winner && !b.draw && think < 0 && endT < 0 && human(b.turn);
  const status = () => ctx.onStatus?.(opp.vsCpu ? S.vsCpu : S.versus);

  const move = (i: number) => {
    const before = b.small.filter(Boolean).length;
    play(b, i);
    moves = legalMoves(b);
    pop = ctx.settings.reducedMotion ? POP : 0;
    const took = b.small.filter(Boolean).length > before;
    beep(ctx.settings.sound, took ? 660 : b.turn === 2 ? 440 : 360, took ? 90 : 35, 'triangle', 0.04);
    if (took) haptic(ctx.settings.vibration, 20);
    if (b.winner || b.draw) {
      if (opp.vsCpu) score = b.winner === 1 ? winPoints(b, 1, opp.level) : b.draw ? DRAW_POINTS : 0;
      ctx.onScore(score);
      const good = !opp.vsCpu || b.winner !== 2;
      beep(ctx.settings.sound, good ? 988 : 180, 300, good ? 'triangle' : 'sawtooth', 0.045);
      if (good) haptic(ctx.settings.vibration, [20, 40, 20, 40, 40]);
      endT = 0;
      return;
    }
    if (!human(b.turn)) think = 0;
    // Keep the keyboard cursor inside the board you were sent to.
    if (b.forced >= 0 && Math.floor(cursor / 9) !== b.forced) cursor = b.forced * 9 + 4;
  };

  const tap = (i: number) => {
    if (!ready()) return;
    if (moves.includes(i)) move(i);
    else beep(ctx.settings.sound, 160, 50, 'sawtooth', 0.025);
  };

  const update = (dt: number) => {
    if (pop < POP) pop += dt;
    if (think >= 0) {
      think += dt;
      if (think > 0.5) {
        think = -1;
        move(bestMove(b, opp.level, rng));
      }
    }
    if (endT >= 0) {
      endT += dt;
      if (endT > 2.2) {
        endT = -1;
        loop.stop();
        render();
        ctx.onShareText?.(S.share(resultText(), boardsWon(b, 1), boardsWon(b, 2)));
        ctx.onGameOver(score);
      }
    }
  };

  const resultText = () => (b.draw ? S.draw : opp.vsCpu ? (b.winner === 1 ? S.youWin : S.cpuWins) : S.sideWins(b.winner as Player));

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    g.fillStyle = palette.bg;
    g.fillRect(0, 0, W, H);

    // Header: marks and boards won.
    g.textBaseline = 'middle';
    for (const p of [1, 2] as Player[]) {
      const left = p === 1;
      const x = left ? 26 : W - 26;
      mark(g, p, x, 26, 18, 3.5);
      g.fillStyle = palette.text;
      g.font = '800 18px ui-monospace, Menlo, monospace';
      g.textAlign = left ? 'left' : 'right';
      g.fillText(String(boardsWon(b, p)), left ? x + 18 : x - 18, 27);
      if (b.turn === p && !b.winner && !b.draw) {
        g.fillStyle = palette.amber;
        g.fillRect(x - 11, 44, 22, 3);
      }
    }
    g.textAlign = 'center';
    g.font = '700 14px system-ui, sans-serif';
    let line: string;
    if (b.winner || b.draw) line = resultText();
    else if (think >= 0 || !human(b.turn)) line = S.thinking;
    else if (b.forced >= 0) line = opp.vsCpu ? S.sentTo : S.sideSent(b.turn);
    else line = opp.vsCpu ? S.anywhere : S.sideAnywhere(b.turn);
    g.fillStyle = b.winner || b.draw ? palette.amber : palette.text;
    g.fillText(line, W / 2, 27);
    g.textBaseline = 'alphabetic';

    // Small boards.
    const playable = new Set(moves.map((i) => Math.floor(i / 9)));
    const myTurn = !b.winner && !b.draw;
    for (let s = 0; s < 9; s++) {
      const { x, y } = smallXY(s);
      const live = myTurn && playable.has(s);
      roundRectPath(g, x - 2, y - 2, SMALL + 4, SMALL + 4, 8);
      g.fillStyle = live ? 'rgba(251,191,36,0.10)' : palette.panel;
      g.fill();
      if (live) {
        g.strokeStyle = palette.amber;
        g.lineWidth = 2;
        g.stroke();
      }
      g.strokeStyle = 'rgba(138,155,189,0.35)';
      g.lineWidth = 1.5;
      g.beginPath();
      for (let k = 1; k < 3; k++) {
        g.moveTo(x + k * CELL, y + 6);
        g.lineTo(x + k * CELL, y + SMALL - 6);
        g.moveTo(x + 6, y + k * CELL);
        g.lineTo(x + SMALL - 6, y + k * CELL);
      }
      g.stroke();
    }
    // Marks.
    for (let i = 0; i < 81; i++) {
      const v = b.cells[i]!;
      if (!v) continue;
      const { r, c } = toRC(i);
      const { x, y } = cellXY(r, c);
      const owner = b.small[Math.floor(i / 9)];
      g.globalAlpha = owner ? 0.3 : 1;
      mark(g, v as Player, x + CELL / 2, y + CELL / 2, CELL * 0.5, 3.5, i === b.last ? pop / POP : 1);
      g.globalAlpha = 1;
      if (i === b.last) {
        g.strokeStyle = 'rgba(251,191,36,0.6)';
        g.lineWidth = 1.5;
        g.strokeRect(x + 3, y + 3, CELL - 6, CELL - 6);
      }
    }
    // Won boards get one big mark; drawn boards a dash.
    for (let s = 0; s < 9; s++) {
      const o = b.small[s];
      if (!o) continue;
      const { x, y } = smallXY(s);
      if (o === 3) {
        g.fillStyle = 'rgba(138,155,189,0.4)';
        g.fillRect(x + 30, y + SMALL / 2 - 3, SMALL - 60, 6);
      } else mark(g, o as Player, x + SMALL / 2, y + SMALL / 2, SMALL * 0.62, 9);
    }
    // The winning line across the big board.
    if (b.winner) {
      const line3 = LINES.find((l) => l.every((s) => b.small[s] === b.winner));
      if (line3) {
        const a = smallXY(line3[0]);
        const z = smallXY(line3[2]);
        g.strokeStyle = palette.amber;
        g.lineWidth = 6;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(a.x + SMALL / 2, a.y + SMALL / 2);
        g.lineTo(z.x + SMALL / 2, z.y + SMALL / 2);
        g.stroke();
      }
    }
    if (keyboard && ready()) {
      const { r, c } = toRC(cursor);
      const { x, y } = cellXY(r, c);
      g.strokeStyle = palette.amber;
      g.lineWidth = 3;
      g.strokeRect(x + 2, y + 2, CELL - 4, CELL - 4);
    }
    g.fillStyle = palette.muted;
    g.font = '13px system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText(S.legend, W / 2, BY + 3 * SMALL + 2 * GAP + 34);
    g.fillText(opp.vsCpu ? S.legendCpu : S.legend2p, W / 2, BY + 3 * SMALL + 2 * GAP + 54);
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    opp = toOpponent(ctx.variant());
    b = newBoard();
    moves = legalMoves(b);
    cursor = fromRC(4, 4);
    think = -1;
    pop = POP;
    endT = -1;
    score = 0;
    ctx.onScore(0);
    status();
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    (window as unknown as { __uttt?: () => Board }).__uttt = () => b;
  }

  return {
    start: () => loop.start(),
    pause: () => loop.stop(),
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (a.type === 'pointer') {
        if (a.phase !== 'up') return;
        keyboard = false;
        // Find the cell, skipping the gaps between small boards.
        for (let r = 0; r < 9; r++)
          for (let c = 0; c < 9; c++) {
            const { x, y } = cellXY(r, c);
            if (a.x >= x && a.x < x + CELL && a.y >= y && a.y < y + CELL) {
              cursor = fromRC(r, c);
              tap(cursor);
              return;
            }
          }
      } else if (a.type === 'direction' && a.pressed) {
        keyboard = true;
        const { r, c } = toRC(cursor);
        const d = { up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] }[a.dir];
        cursor = fromRC((r + d[0]! + 9) % 9, (c + d[1]! + 9) % 9);
      } else if (a.type === 'primary') {
        if (keyboard) tap(cursor);
        keyboard = true;
      }
    },
    dispose: () => loop.stop(),
  };
}
