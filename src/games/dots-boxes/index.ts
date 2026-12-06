import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { palette, prepareContext } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { createRng } from '../shared/math';
import { toOpponent } from '../shared/opponent';
import { C, DRAW_POINTS, H_LINES, R, bestLine, draw, newBoard, over, winPoints, type Board, type Player } from './logic';
import { STRINGS } from './strings';

export const W = 360;
export const H = 480;
const GAP = 56;
const BX = (W - C * GAP) / 2;
const BY = 92;
const COLOR: Record<Player, string> = { 1: '#fb7185', 2: '#2dd4bf' };
const FILL: Record<Player, string> = { 1: 'rgba(251,113,133,0.22)', 2: 'rgba(45,212,191,0.22)' };

/** Endpoints of a line in screen coordinates. */
function ends(line: number) {
  if (line < H_LINES) {
    const r = Math.floor(line / C);
    const c = line % C;
    return { x1: BX + c * GAP, y1: BY + r * GAP, x2: BX + (c + 1) * GAP, y2: BY + r * GAP };
  }
  const k = line - H_LINES;
  const r = Math.floor(k / (C + 1));
  const c = k % (C + 1);
  return { x1: BX + c * GAP, y1: BY + r * GAP, x2: BX + c * GAP, y2: BY + (r + 1) * GAP };
}

/** Keyboard lattice: (y, x) with y in 0..2R, x in 0..2C; lines sit where y + x is odd. */
const latticeToLine = (y: number, x: number) => (y % 2 === 0 ? (y / 2) * C + (x - 1) / 2 : H_LINES + ((y - 1) / 2) * (C + 1) + x / 2);

export default function createDotsBoxes(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const rng = createRng();
  let opp = toOpponent(ctx.variant());
  let b: Board = newBoard();
  let cur = { y: 0, x: 1 };
  let keyboard = false;
  let hover = -1;
  let think = -1;
  let flash = 0;
  let endT = -1;
  let score = 0;

  const human = (p: Player) => !opp.vsCpu || p === 1;
  const ready = () => !over(b) && think < 0 && endT < 0 && human(b.turn);
  const status = () => ctx.onStatus?.(opp.vsCpu ? S.vsCpu : S.versus);

  const play = (line: number) => {
    const made = draw(b, line);
    if (made) {
      flash = 0.4;
      beep(ctx.settings.sound, 620 + made * 80, 80, 'triangle', 0.045);
      haptic(ctx.settings.vibration, 18);
    } else beep(ctx.settings.sound, 330, 30, 'square', 0.025);
    if (over(b)) {
      const [x, o] = b.score;
      const w: Player | 0 = x > o ? 1 : o > x ? 2 : 0;
      if (opp.vsCpu) score = w === 1 ? winPoints(b, 1, opp.level) : w === 0 ? DRAW_POINTS : 0;
      ctx.onScore(score);
      const good = !opp.vsCpu || w !== 2;
      beep(ctx.settings.sound, good ? 988 : 180, 300, good ? 'triangle' : 'sawtooth', 0.045);
      if (good) haptic(ctx.settings.vibration, [20, 40, 20, 40, 40]);
      endT = 0;
      return;
    }
    if (!human(b.turn)) think = 0;
  };

  /** The open line nearest a point, within reach. */
  const lineAt = (x: number, y: number): number => {
    let best = -1;
    let bestD = 24;
    for (let l = 0; l < b.lines.length; l++) {
      if (b.lines[l]) continue;
      const e = ends(l);
      const d = Math.hypot(x - (e.x1 + e.x2) / 2, y - (e.y1 + e.y2) / 2);
      if (d < bestD) {
        bestD = d;
        best = l;
      }
    }
    return best;
  };

  const resultText = () => {
    const [x, o] = b.score;
    if (x === o) return S.draw;
    const w: Player = x > o ? 1 : 2;
    return opp.vsCpu ? (w === 1 ? S.youWin : S.cpuWins) : S.sideWins(w);
  };

  const update = (dt: number) => {
    if (flash > 0) flash -= dt;
    if (think >= 0) {
      think += dt;
      // A beat between the computer's moves, a little quicker while it takes boxes.
      if (think > (flash > 0 ? 0.35 : 0.55)) {
        think = -1;
        play(bestLine(b, opp.level, rng));
      }
    }
    if (endT >= 0) {
      endT += dt;
      if (endT > 2.2) {
        endT = -1;
        loop.stop();
        render();
        ctx.onShareText?.(S.share(resultText(), b.score[0], b.score[1]));
        ctx.onGameOver(score);
      }
    }
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    g.fillStyle = palette.bg;
    g.fillRect(0, 0, W, H);

    // Scores.
    g.textBaseline = 'middle';
    for (const p of [1, 2] as Player[]) {
      const left = p === 1;
      const x = left ? 22 : W - 22;
      g.fillStyle = COLOR[p];
      g.fillRect(left ? x : x - 16, 18, 16, 16);
      g.fillStyle = palette.text;
      g.font = '800 20px ui-monospace, Menlo, monospace';
      g.textAlign = left ? 'left' : 'right';
      g.fillText(String(b.score[p - 1]), left ? x + 24 : x - 24, 27);
      g.fillStyle = palette.muted;
      g.font = '600 11px system-ui, sans-serif';
      g.fillText(opp.vsCpu ? (left ? S.you : S.cpu) : S.side(p), left ? x : x, 50);
      if (b.turn === p && !over(b)) {
        g.fillStyle = palette.amber;
        g.fillRect(left ? x : x - 40, 60, 40, 3);
      }
    }
    g.textAlign = 'center';
    g.font = '700 14px system-ui, sans-serif';
    g.fillStyle = over(b) ? palette.amber : flash > 0 ? palette.amber : palette.text;
    g.fillText(over(b) ? resultText() : flash > 0 && human(b.turn) ? S.again : think >= 0 || !human(b.turn) ? S.thinking : opp.vsCpu ? S.yourTurn : S.sideTurn(b.turn), W / 2, 27);
    g.textBaseline = 'alphabetic';

    // Boxes.
    for (let i = 0; i < R * C; i++) {
      const o = b.boxes[i] as Player | 0;
      if (!o) continue;
      const x = BX + (i % C) * GAP;
      const y = BY + Math.floor(i / C) * GAP;
      g.fillStyle = FILL[o];
      g.fillRect(x + 3, y + 3, GAP - 6, GAP - 6);
      g.fillStyle = COLOR[o];
      g.font = '800 20px system-ui, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(opp.vsCpu ? (o === 1 ? S.youMark : S.cpuMark) : S.mark(o), x + GAP / 2, y + GAP / 2 + 1);
      g.textBaseline = 'alphabetic';
    }
    // Lines: faint guides for open ones, colours for drawn ones.
    const pointed = keyboard ? latticeToLine(cur.y, cur.x) : hover;
    g.lineCap = 'round';
    for (let l = 0; l < b.lines.length; l++) {
      const e = ends(l);
      const v = b.lines[l] as Player | 0;
      g.beginPath();
      g.moveTo(e.x1, e.y1);
      g.lineTo(e.x2, e.y2);
      if (v) {
        g.strokeStyle = COLOR[v];
        g.lineWidth = l === b.last ? 7 : 5;
      } else if (l === pointed && ready()) {
        g.strokeStyle = 'rgba(251,191,36,0.75)';
        g.lineWidth = 5;
      } else {
        g.strokeStyle = 'rgba(138,155,189,0.16)';
        g.lineWidth = 3;
      }
      g.stroke();
    }
    g.fillStyle = palette.text;
    for (let r = 0; r <= R; r++)
      for (let c = 0; c <= C; c++) {
        g.beginPath();
        g.arc(BX + c * GAP, BY + r * GAP, 4.5, 0, Math.PI * 2);
        g.fill();
      }
    g.fillStyle = palette.muted;
    g.font = '13px system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText(S.legend, W / 2, BY + R * GAP + 40);
    g.fillText(opp.vsCpu ? S.legendCpu : S.legend2p, W / 2, BY + R * GAP + 60);
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    opp = toOpponent(ctx.variant());
    b = newBoard();
    cur = { y: 0, x: 1 };
    hover = -1;
    think = -1;
    flash = 0;
    endT = -1;
    score = 0;
    ctx.onScore(0);
    status();
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    (window as unknown as { __dots?: () => Board }).__dots = () => b;
  }

  return {
    start: () => loop.start(),
    pause: () => loop.stop(),
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (a.type === 'pointer') {
        keyboard = false;
        hover = lineAt(a.x, a.y);
        if (a.phase !== 'up') return;
        if (hover >= 0 && ready()) play(hover);
        hover = -1;
      } else if (a.type === 'direction' && a.pressed) {
        keyboard = true;
        const d = { up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] }[a.dir];
        let y = Math.max(0, Math.min(2 * R, cur.y + d[0]!));
        let x = Math.max(0, Math.min(2 * C, cur.x + d[1]!));
        // Landed on a dot or a box: step sideways onto a line.
        if ((y + x) % 2 === 0) {
          if (d[0]) x = x > 0 ? x - 1 : x + 1;
          else y = y > 0 ? y - 1 : y + 1;
        }
        cur = { y, x };
      } else if (a.type === 'primary') {
        if (keyboard && ready()) {
          const l = latticeToLine(cur.y, cur.x);
          if (!b.lines[l]) play(l);
        }
        keyboard = true;
      }
    },
    dispose: () => loop.stop(),
  };
}
