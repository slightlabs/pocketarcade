import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { palette, prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { createRng } from '../shared/math';
import { COLS, DRAW_POINTS, ROWS, bestMove, canDrop, drop, landingRow, newBoard, winPoints, type Board, type Level, type Player } from './logic';
import { STRINGS } from './strings';

export const W = 360;
export const H = 480;
const CELL = 48;
const BX = (W - COLS * CELL) / 2;
const BY = 104;
const HOVER_Y = 74;

const DISC: Record<Player, { fill: string; edge: string }> = {
  1: { fill: '#fbbf24', edge: '#b45309' },
  2: { fill: '#2dd4bf', edge: '#0f766e' },
};

/** Discs carry a mark as well as a colour: a dot or a ring. */
function drawDisc(g: CanvasRenderingContext2D, x: number, y: number, p: Player, r = CELL * 0.4, alpha = 1) {
  g.globalAlpha = alpha;
  g.fillStyle = DISC[p].fill;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = DISC[p].edge;
  g.lineWidth = 3;
  g.stroke();
  g.strokeStyle = DISC[p].edge;
  g.fillStyle = DISC[p].edge;
  g.lineWidth = 2.5;
  g.beginPath();
  if (p === 1) {
    g.arc(x, y, r * 0.28, 0, Math.PI * 2);
    g.fill();
  } else {
    g.arc(x, y, r * 0.45, 0, Math.PI * 2);
    g.stroke();
  }
  g.globalAlpha = 1;
}

export default function createFourRow(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const rng = createRng();
  const mode = () => ctx.variant() || 'normal';
  const vsCpu = () => mode() !== '2p';
  const level = (): Level => (mode() === 'easy' || mode() === 'hard' ? mode() : 'normal') as Level;

  let b: Board = newBoard();
  let games = 0;
  let wins = 0;
  let score = 0;
  let col = 3;
  let keyboard = false;
  /** Disc falling into place. */
  let fall: { col: number; row: number; p: Player; y: number; v: number } | null = null;
  let think = -1;
  /** Seconds since the game ended (waiting for a tap to go on). */
  let doneT = -1;
  let result = '';
  let endT = -1;

  const human = (p: Player) => !vsCpu() || p === 1;
  const status = () => ctx.onStatus?.(vsCpu() ? S.status(wins, games) : S.versus);

  const startGame = () => {
    // Against the computer, players take turns to go first.
    b = newBoard(vsCpu() && games % 2 === 1 ? 2 : 1);
    fall = null;
    doneT = -1;
    result = '';
    col = 3;
    think = !human(b.turn) ? 0 : -1;
  };

  const play = (c: number) => {
    if (fall || doneT >= 0 || endT >= 0 || !canDrop(b, c)) return false;
    const row = landingRow(b, c);
    const p = b.turn;
    fall = { col: c, row, p, y: HOVER_Y, v: 0 };
    if (ctx.settings.reducedMotion) fall.y = BY + row * CELL + CELL / 2;
    drop(b, c);
    beep(ctx.settings.sound, p === 1 ? 420 : 360, 40, 'triangle', 0.04);
    return true;
  };

  const settle = () => {
    fall = null;
    beep(ctx.settings.sound, 200, 50, 'square', 0.03);
    haptic(ctx.settings.vibration, 12);
    if (b.winner || b.draw) {
      games++;
      if (!vsCpu()) {
        // Two players share a device, so there's no score to keep.
        result = b.draw ? S.draw : S.playerWins(b.winner as Player);
      } else if (b.draw) {
        score += DRAW_POINTS;
        result = S.drawPoints(DRAW_POINTS);
      } else if (b.winner === 1) {
        wins++;
        const pts = winPoints(b, level());
        score += pts;
        result = S.youWin(pts);
        beep(ctx.settings.sound, 988, 260, 'triangle');
        haptic(ctx.settings.vibration, [20, 40, 20, 40, 40]);
      } else {
        result = S.cpuWins;
        beep(ctx.settings.sound, 160, 300, 'sawtooth', 0.04);
      }
      ctx.onScore(score);
      status();
      // The run ends at the first loss (or after any two-player game).
      if (!vsCpu() || b.winner === 2) endT = 0;
      else doneT = 0;
      return;
    }
    if (!human(b.turn)) think = 0;
  };

  const update = (dt: number) => {
    if (fall) {
      const target = BY + fall.row * CELL + CELL / 2;
      fall.v += 2400 * dt;
      fall.y += fall.v * dt;
      if (fall.y >= target) {
        fall.y = target;
        settle();
      }
    }
    if (think >= 0) {
      think += dt;
      if (think > 0.45) {
        think = -1;
        play(bestMove(b, level(), rng));
      }
    }
    if (doneT >= 0) doneT += dt;
    if (endT >= 0) {
      endT += dt;
      if (endT > 1.8) {
        endT = -1;
        loop.stop();
        render();
        ctx.onShareText?.(vsCpu() ? S.share(score, wins) : `Four in a Row: ${result}`);
        ctx.onGameOver(score);
      }
    }
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    g.fillStyle = palette.bg;
    g.fillRect(0, 0, W, H);

    // Whose turn.
    g.textAlign = 'center';
    g.font = '700 16px system-ui, sans-serif';
    let line = result;
    if (!line) {
      if (think >= 0) line = S.thinking;
      else if (vsCpu()) line = S.yourTurn;
      else line = S.playerTurn(b.turn);
    }
    g.fillStyle = result ? palette.amber : palette.text;
    g.fillText(line, W / 2, 28);
    if (!result) {
      drawDisc(g, W / 2 - g.measureText(line).width / 2 - 18, 23, b.turn, 9);
    }

    // Hovering disc over the chosen column.
    if (!fall && !result && human(b.turn) && think < 0) drawDisc(g, BX + col * CELL + CELL / 2, HOVER_Y, b.turn, CELL * 0.4, 0.85);

    // Board face with holes.
    g.fillStyle = '#1d3d8f';
    roundRectPath(g, BX - 8, BY - 8, COLS * CELL + 16, ROWS * CELL + 16, 14);
    g.fill();
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++) {
        const i = r * COLS + c;
        const x = BX + c * CELL + CELL / 2;
        const y = BY + r * CELL + CELL / 2;
        const v = b.cells[i]!;
        const falling = fall && fall.col === c && fall.row === r;
        if (v && !falling) drawDisc(g, x, y, v);
        else {
          g.fillStyle = '#0b1530';
          g.beginPath();
          g.arc(x, y, CELL * 0.4, 0, Math.PI * 2);
          g.fill();
        }
      }
    if (fall) drawDisc(g, BX + fall.col * CELL + CELL / 2, fall.y, fall.p);
    // Winning line.
    if (b.line.length && !fall) {
      g.strokeStyle = '#ffffff';
      g.lineWidth = 4;
      for (const i of b.line) {
        g.beginPath();
        g.arc(BX + (i % COLS) * CELL + CELL / 2, BY + Math.floor(i / COLS) * CELL + CELL / 2, CELL * 0.43, 0, Math.PI * 2);
        g.stroke();
      }
    }
    // Column numbers (keyboard).
    g.fillStyle = palette.muted;
    g.font = '600 12px ui-monospace, Menlo, monospace';
    for (let c = 0; c < COLS; c++) g.fillText(String(c + 1), BX + c * CELL + CELL / 2, BY + ROWS * CELL + 26);
    if (keyboard && !result) {
      g.strokeStyle = palette.amber;
      g.lineWidth = 2;
      g.strokeRect(BX + col * CELL + 4, BY - 4, CELL - 8, ROWS * CELL + 8);
    }

    g.font = '600 14px system-ui, sans-serif';
    g.fillStyle = palette.muted;
    if (doneT >= 0) {
      g.fillStyle = palette.text;
      g.fillText(S.next, W / 2, H - 28);
    } else if (vsCpu()) {
      g.fillText(S.legend, W / 2, H - 28);
    }
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    games = 0;
    wins = 0;
    score = 0;
    think = -1;
    endT = -1;
    startGame();
    ctx.onScore(0);
    status();
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    (window as unknown as { __fourRow?: () => Board }).__fourRow = () => b;
  }

  const goOn = () => {
    if (doneT < 0.4) return;
    startGame();
  };
  const ready = () => !fall && think < 0 && endT < 0 && !result && human(b.turn);

  return {
    start: () => loop.start(),
    pause: () => loop.stop(),
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (doneT >= 0) {
        if (a.type === 'primary' || (a.type === 'pointer' && a.phase === 'up')) goOn();
        return;
      }
      if (a.type === 'pointer') {
        keyboard = false;
        const c = Math.floor((a.x - BX) / CELL);
        if (c < 0 || c >= COLS) return;
        col = c;
        if (a.phase === 'up' && ready()) play(c);
      } else if (a.type === 'direction' && a.pressed) {
        keyboard = true;
        if (a.dir === 'left') col = (col + COLS - 1) % COLS;
        else if (a.dir === 'right') col = (col + 1) % COLS;
        else if (a.dir === 'down' && ready()) play(col);
      } else if (a.type === 'primary') {
        if (keyboard && ready()) play(col);
        keyboard = true;
      } else if (a.type === 'digit' && a.value >= 1 && a.value <= COLS && ready()) {
        keyboard = true;
        col = a.value - 1;
        play(col);
      }
    },
    dispose: () => loop.stop(),
  };
}
