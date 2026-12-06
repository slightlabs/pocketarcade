import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { palette, prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { createRng } from '../shared/math';
import { toOpponent } from '../shared/opponent';
import { createTapper, drawButton, hit, type Btn } from '../shared/ui';
import {
  BAR,
  BLACK,
  OFF,
  WHITE,
  abs,
  applyStep,
  bestPlay,
  cloneState,
  count,
  diceFor,
  legalSteps,
  newState,
  other,
  pips,
  rel,
  rollDie,
  spendDie,
  winMultiplier,
  winPoints,
  winner,
  type Side,
  type State,
  type Step,
} from './logic';
import { STRINGS } from './strings';

export const W = 360;
export const H = 556;
const BX = 12;
const PW = 26;
const BAR_W = 24;
const BY = 86;
const BH = 330;
const R = 12;
const TRI = 140;
const SLIDE = 0.2;
const HOME_X = BX + 6 * PW + BAR_W;
/** Bear-off trays: White's below the board, Black's above (both on the home side). */
const TRAY: Record<Side, Btn> = {
  [WHITE]: { x: HOME_X, y: BY + BH + 6, w: 6 * PW, h: 28 },
  [BLACK]: { x: HOME_X, y: BY - 34, w: 6 * PW, h: 28 },
} as Record<Side, Btn>;
const UNDO: Btn = { x: 12, y: BY + BH + 46, w: 92, h: 46 };
const MAIN: Btn = { x: W - 104, y: BY + BH + 46, w: 92, h: 46 };

/** Screen column (0–11, left to right) and half of White's point a. */
const colOf = (a: number) => (a <= 12 ? { col: 12 - a, top: false } : { col: a - 13, top: true });
const colX = (col: number) => BX + col * PW + PW / 2 + (col >= 6 ? BAR_W : 0);

/** Centre of checker k (from the edge) on White's point a, or the bar. */
function checkerXY(side: Side, a: number, k: number) {
  if (a === BAR) {
    const x = BX + 6 * PW + BAR_W / 2;
    // White waits on the top half (it enters there), Black on the bottom.
    return side === WHITE ? { x, y: BY + BH / 2 - 22 - k * 20 } : { x, y: BY + BH / 2 + 22 + k * 20 };
  }
  const { col, top } = colOf(a);
  const kk = Math.min(k, 4);
  return { x: colX(col), y: top ? BY + R + 2 + kk * 2 * R : BY + BH - R - 2 - kk * 2 * R };
}

const COLORS: Record<Side, { fill: string; edge: string; ink: string }> = {
  [WHITE]: { fill: '#f1f5f9', edge: '#64748b', ink: '#0f172a' },
  [BLACK]: { fill: '#1f2937', edge: '#94a3b8', ink: '#f8fafc' },
} as Record<Side, { fill: string; edge: string; ink: string }>;

function drawChecker(g: CanvasRenderingContext2D, x: number, y: number, side: Side, label = '') {
  const c = COLORS[side];
  g.fillStyle = 'rgba(0,0,0,0.3)';
  g.beginPath();
  g.arc(x, y + 2, R, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = c.fill;
  g.beginPath();
  g.arc(x, y, R - 0.5, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = c.edge;
  g.lineWidth = 1.5;
  g.stroke();
  g.beginPath();
  g.arc(x, y, R * 0.55, 0, Math.PI * 2);
  g.stroke();
  if (label) {
    g.fillStyle = c.ink;
    g.font = '800 12px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(label, x, y + 1);
    g.textBaseline = 'alphabetic';
  }
}

function drawDie(g: CanvasRenderingContext2D, x: number, y: number, size: number, v: number, side: Side, used: boolean) {
  g.globalAlpha = used ? 0.3 : 1;
  roundRectPath(g, x, y, size, size, 7);
  g.fillStyle = side === WHITE ? '#f8fafc' : '#1f2937';
  g.fill();
  g.strokeStyle = side === WHITE ? '#94a3b8' : '#64748b';
  g.lineWidth = 1.5;
  g.stroke();
  g.fillStyle = side === WHITE ? '#0f172a' : '#f8fafc';
  const q = size / 4;
  const spots: Record<number, [number, number][]> = {
    1: [[2, 2]],
    2: [
      [1, 1],
      [3, 3],
    ],
    3: [
      [1, 1],
      [2, 2],
      [3, 3],
    ],
    4: [
      [1, 1],
      [3, 1],
      [1, 3],
      [3, 3],
    ],
    5: [
      [1, 1],
      [3, 1],
      [2, 2],
      [1, 3],
      [3, 3],
    ],
    6: [
      [1, 1],
      [3, 1],
      [1, 2],
      [3, 2],
      [1, 3],
      [3, 3],
    ],
  };
  for (const [sx, sy] of spots[v] ?? []) {
    g.beginPath();
    g.arc(x + sx * q, y + sy * q, size * 0.085, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;
}

type Phase = 'opening' | 'roll' | 'move' | 'cpu' | 'over';

export default function createBackgammon(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const rng = createRng();
  let opp = toOpponent(ctx.variant());
  let st: State = newState();
  let phase: Phase = 'opening';
  /** The roll as shown, and the dice still to use. */
  let rolled: number[] = [];
  let dice: number[] = [];
  let opening: [number, number] = [1, 1];
  let steps: Step[] = [];
  let sel = -1;
  let history: { st: State; dice: number[] }[] = [];
  let anim: { step: Step; side: Side; t: number } | null = null;
  let queue: Step[] = [];
  let timer = 0;
  let tumble = 0;
  let msg = '';
  let msgT = 0;
  let cursor = 1;
  let keyboard = false;
  let score = 0;
  let endT = -1;
  /** The computer has rolled and plans its play once the dice land. */
  let tumbleThen = false;
  const tapper = createTapper(14);

  const human = (s: Side) => !opp.vsCpu || s === WHITE;
  const say = (m: string, t = 1.6) => {
    msg = m;
    msgT = t;
  };
  const status = () => ctx.onStatus?.(opp.vsCpu ? S.vsCpu : S.versus);

  const refresh = () => {
    steps = phase === 'move' ? legalSteps(st, dice) : [];
    sel = steps.length && steps.every((m) => m.from === BAR) ? BAR : -1;
  };

  const roll = () => {
    const a = rollDie(rng);
    const b = rollDie(rng);
    rolled = [a, b];
    dice = diceFor(a, b);
    tumble = ctx.settings.reducedMotion ? 0 : 0.45;
    beep(ctx.settings.sound, 260, 50, 'square', 0.03);
    haptic(ctx.settings.vibration, 12);
  };

  /** Begin the side-to-move's turn with `dice` already set. */
  const beginMoves = () => {
    history = [];
    if (human(st.turn)) {
      phase = 'move';
      refresh();
      if (!steps.length) {
        say(S.noMoves);
        timer = 1.4;
      }
    } else {
      phase = 'cpu';
      queue = bestPlay(st, dice, opp.level, rng);
      if (!queue.length) say(S.cpuNoMoves);
      timer = 0.7;
    }
  };

  const endTurn = () => {
    st.turn = other(st.turn);
    sel = -1;
    steps = [];
    history = [];
    dice = [];
    if (human(st.turn)) {
      phase = 'roll';
      rolled = [];
    } else {
      phase = 'cpu';
      queue = [];
      rolled = [];
      timer = 0.6;
    }
  };

  const startStep = (m: Step) => {
    anim = { step: m, side: st.turn, t: ctx.settings.reducedMotion ? SLIDE : 0 };
  };

  const finishStep = () => {
    const { step } = anim!;
    anim = null;
    if (phase === 'move') history.push({ st: cloneState(st), dice: [...dice] });
    applyStep(st, step);
    dice = spendDie(dice, step.die);
    if (step.hit) {
      beep(ctx.settings.sound, 520, 70, 'square', 0.04);
      haptic(ctx.settings.vibration, 25);
    } else beep(ctx.settings.sound, step.to === OFF ? 660 : 340, 35, 'triangle', 0.035);
    const w = winner(st);
    if (w !== null) {
      phase = 'over';
      const mult = winMultiplier(st, w);
      if (opp.vsCpu) score = w === WHITE ? winPoints(st, WHITE, opp.level) : 0;
      ctx.onScore(score);
      const kind = mult === 3 ? S.backgammon : mult === 2 ? S.gammon : '';
      say(`${opp.vsCpu ? (w === WHITE ? S.youWin : S.cpuWins) : S.sideWins(w)}${kind ? ` · ${kind}` : ''}`, 99);
      const good = !opp.vsCpu || w === WHITE;
      beep(ctx.settings.sound, good ? 988 : 180, 300, good ? 'triangle' : 'sawtooth', 0.045);
      endT = 0;
      return;
    }
    if (phase === 'move') refresh();
  };

  /** White's point (or bar/off) under a screen position, or null. */
  const slotAt = (x: number, y: number): number | null => {
    if (hit(TRAY[st.turn], x, y)) return OFF;
    if (y < BY || y > BY + BH) return null;
    const barX = BX + 6 * PW;
    if (x >= barX && x < barX + BAR_W) return BAR;
    const col = Math.floor((x - BX - (x >= barX + BAR_W ? BAR_W : 0)) / PW);
    if (col < 0 || col > 11) return null;
    return y < BY + BH / 2 ? col + 13 : 12 - col;
  };

  /** Steps (one, or two with the same checker) that take `from` to `to`. */
  const route = (from: number, to: number): Step[] | null => {
    const direct = steps.filter((m) => m.from === from && m.to === to).sort((a, b) => a.die - b.die);
    if (direct.length) return [direct[0]!];
    for (const a of steps.filter((m) => m.from === from && m.to !== OFF)) {
      const next = cloneState(st);
      applyStep(next, a);
      const b = legalSteps(next, spendDie(dice, a.die)).find((m) => m.from === a.to && m.to === to);
      if (b) return [a, b];
    }
    return null;
  };

  /** Tap on White's point a (or BAR/OFF) during a human move. */
  const tapSlot = (a: number) => {
    if (phase !== 'move' || anim || queue.length) return;
    const p = a === BAR || a === OFF ? a : rel(st.turn, a);
    if (sel >= 0 && p !== sel) {
      const r = route(sel, p);
      if (r) {
        startStep(r[0]!);
        queue = r.slice(1);
        sel = -1;
        return;
      }
    }
    if (p !== OFF && steps.some((m) => m.from === p)) {
      sel = sel === p && p !== BAR ? -1 : p;
      beep(ctx.settings.sound, 480, 20, 'square', 0.02);
    } else if (steps.length && sel !== BAR) sel = -1;
  };

  const undo = () => {
    if (phase !== 'move' || anim || queue.length || !history.length) return;
    const h = history.pop()!;
    st = h.st;
    dice = h.dice;
    refresh();
  };

  const mainButton = () => {
    if (anim || queue.length) return;
    if (phase === 'roll') {
      roll();
      timer = 0;
      phase = 'move';
      // Wait for the dice to land before showing moves.
      steps = [];
      sel = -1;
      if (tumble <= 0) beginMoves();
      return;
    }
    if (phase === 'move' && !steps.length && tumble <= 0) endTurn();
  };

  const update = (dt: number) => {
    if (msgT > 0 && phase !== 'over') msgT -= dt;
    if (tumble > 0) {
      tumble -= dt;
      if (tumble <= 0 && phase === 'move' && !history.length && !steps.length) beginMoves();
      return;
    }
    if (anim) {
      anim.t += dt;
      if (anim.t >= SLIDE) {
        finishStep();
        if (phase !== 'over' && queue.length && phase === 'move') startStep(queue.shift()!);
        else if (phase === 'cpu') timer = 0.28;
      }
      return;
    }
    if (phase === 'over') {
      endT += dt;
      if (endT > 2.4) {
        endT = -1;
        phase = 'opening';
        loop.stop();
        render();
        ctx.onShareText?.(S.share(msg, score));
        ctx.onGameOver(score);
      }
      return;
    }
    if (phase === 'opening') {
      timer -= dt;
      if (timer <= 0) {
        st.turn = opening[0] > opening[1] ? WHITE : BLACK;
        rolled = [opening[0], opening[1]];
        dice = [opening[0], opening[1]];
        beginMoves();
      }
      return;
    }
    if (phase === 'move' && !steps.length && timer > 0 && !history.length) {
      // No legal moves at all: pass after the message.
      timer -= dt;
      if (timer <= 0) endTurn();
      return;
    }
    if (phase === 'cpu') {
      timer -= dt;
      if (timer > 0) return;
      if (!rolled.length) {
        roll();
        timer = 0;
        queue = [];
        // After the tumble, plan the play.
        tumbleThen = true;
        return;
      }
      if (tumbleThen) {
        tumbleThen = false;
        beginMoves();
        return;
      }
      if (queue.length) startStep(queue.shift()!);
      else endTurn();
    }
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    g.fillStyle = palette.bg;
    g.fillRect(0, 0, W, H);

    // Header: pip counts and status.
    g.textBaseline = 'middle';
    for (const side of [WHITE, BLACK] as Side[]) {
      const left = side === WHITE;
      const x = left ? 24 : W - 24;
      drawChecker(g, x, 20, side);
      g.fillStyle = palette.text;
      g.font = '800 15px ui-monospace, Menlo, monospace';
      g.textAlign = left ? 'left' : 'right';
      g.fillText(String(pips(st, side)), left ? x + 18 : x - 18, 15);
      g.fillStyle = palette.muted;
      g.font = '600 10px system-ui, sans-serif';
      g.fillText(S.pips, left ? x + 18 : x - 18, 30);
      if (st.turn === side && phase !== 'opening' && phase !== 'over') {
        g.fillStyle = palette.amber;
        g.fillRect(x - 10, 40, 20, 3);
      }
    }
    g.textAlign = 'center';
    g.font = '700 14px system-ui, sans-serif';
    let line: string;
    if (msgT > 0) line = msg;
    else if (phase === 'opening') line = S.opening;
    else if (phase === 'cpu') line = S.thinking;
    else if (phase === 'roll') line = opp.vsCpu ? S.yourRoll : S.sideRoll(st.turn);
    else if (!steps.length && tumble <= 0) line = S.done;
    else line = sel >= 0 ? S.pickTarget : opp.vsCpu ? S.yourMove : S.sideMove(st.turn);
    g.fillStyle = msgT > 0 ? palette.amber : palette.muted;
    g.fillText(line, W / 2, 19);
    g.textBaseline = 'alphabetic';

    // Board.
    roundRectPath(g, BX - 6, BY - 6, 12 * PW + BAR_W + 12, BH + 12, 8);
    g.fillStyle = '#5b3a1e';
    g.fill();
    g.fillStyle = '#1f4a3a';
    g.fillRect(BX, BY, 6 * PW, BH);
    g.fillRect(HOME_X, BY, 6 * PW, BH);
    const targets = new Set<number>();
    if (sel >= 0) for (const m of steps) if (m.from === sel) targets.add(m.to === OFF ? OFF : abs(st.turn, m.to));
    if (sel >= 0)
      for (const a of steps.filter((m) => m.from === sel && m.to !== OFF)) {
        const next = cloneState(st);
        applyStep(next, a);
        for (const b of legalSteps(next, spendDie(dice, a.die))) if (b.from === a.to) targets.add(b.to === OFF ? OFF : abs(st.turn, b.to));
      }
    for (let a = 1; a <= 24; a++) {
      const { col, top } = colOf(a);
      const x0 = colX(col) - PW / 2;
      const y0 = top ? BY : BY + BH;
      g.fillStyle = col % 2 ? '#e7d3a8' : '#b45309';
      g.beginPath();
      g.moveTo(x0 + 1, y0);
      g.lineTo(x0 + PW - 1, y0);
      g.lineTo(x0 + PW / 2, top ? y0 + TRI : y0 - TRI);
      g.closePath();
      g.fill();
      if (targets.has(a)) {
        g.fillStyle = 'rgba(45,212,191,0.55)';
        g.beginPath();
        g.arc(colX(col), top ? BY + TRI + 10 : BY + BH - TRI - 10, 5, 0, Math.PI * 2);
        g.fill();
      }
    }
    // Trays.
    for (const side of [WHITE, BLACK] as Side[]) {
      const t = TRAY[side];
      roundRectPath(g, t.x, t.y, t.w, t.h, 6);
      g.fillStyle = side === st.turn && targets.has(OFF) ? '#134e4a' : '#13224a';
      g.fill();
      g.strokeStyle = side === st.turn && targets.has(OFF) ? palette.cyan : 'rgba(138,155,189,0.3)';
      g.lineWidth = 1.5;
      g.stroke();
      for (let k = 0; k < st.off[side]; k++) {
        g.fillStyle = COLORS[side].fill;
        g.fillRect(t.x + 6 + k * 10, t.y + 5, 7, t.h - 10);
        g.strokeStyle = COLORS[side].edge;
        g.lineWidth = 1;
        g.strokeRect(t.x + 6 + k * 10, t.y + 5, 7, t.h - 10);
      }
      if (!st.off[side]) {
        g.fillStyle = palette.muted;
        g.font = '600 11px system-ui, sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(S.off, t.x + t.w / 2, t.y + t.h / 2 + 1);
        g.textBaseline = 'alphabetic';
      }
    }

    // Checkers.
    const sources = new Set(phase === 'move' && !anim ? steps.map((m) => m.from) : []);
    const moving = anim ? { side: anim.side, a: anim.step.from === BAR ? BAR : abs(anim.side, anim.step.from) } : null;
    const drawStack = (side: Side, a: number, n: number) => {
      const shown = moving && moving.side === side && moving.a === a ? n - 1 : n;
      for (let k = 0; k < Math.min(shown, 5); k++) {
        const { x, y } = checkerXY(side, a, k);
        drawChecker(g, x, y, side, k === 4 && shown > 5 ? String(shown) : '');
      }
      if (side !== st.turn || !shown) return;
      const p = a === BAR ? BAR : rel(side, a);
      const top = checkerXY(side, a, Math.min(shown, 5) - 1);
      if (p === sel || sources.has(p)) {
        g.strokeStyle = p === sel ? palette.amber : palette.cyan;
        g.lineWidth = p === sel ? 3 : 2;
        g.beginPath();
        g.arc(top.x, top.y, R + 2, 0, Math.PI * 2);
        g.stroke();
      }
    };
    for (let a = 1; a <= 24; a++) {
      const v = st.pts[a - 1]!;
      if (v) drawStack(v > 0 ? WHITE : BLACK, a, Math.abs(v));
    }
    for (const side of [WHITE, BLACK] as Side[]) if (st.bar[side]) drawStack(side, BAR, st.bar[side]);
    if (anim) {
      const { step, side } = anim;
      const fromA = step.from === BAR ? BAR : abs(side, step.from);
      const a0 = checkerXY(side, fromA, (fromA === BAR ? st.bar[side] : count(st, side, step.from)) - 1);
      let z: { x: number; y: number };
      if (step.to === OFF) z = { x: TRAY[side].x + 10 + st.off[side] * 10, y: TRAY[side].y + TRAY[side].h / 2 };
      else {
        const toA = abs(side, step.to);
        z = checkerXY(side, toA, step.hit ? 0 : count(st, side, step.to));
      }
      const f = Math.min(1, anim.t / SLIDE);
      const e = f * (2 - f);
      drawChecker(g, a0.x + (z.x - a0.x) * e, a0.y + (z.y - a0.y) * e - Math.sin(f * Math.PI) * 14, side);
    }
    if (keyboard && phase === 'move') {
      g.strokeStyle = palette.amber;
      g.lineWidth = 2.5;
      if (cursor === OFF) {
        const t = TRAY[st.turn];
        g.strokeRect(t.x - 3, t.y - 3, t.w + 6, t.h + 6);
      } else if (cursor === BAR) g.strokeRect(BX + 6 * PW + 1, BY + 1, BAR_W - 2, BH - 2);
      else {
        const { col, top } = colOf(cursor);
        g.strokeRect(colX(col) - PW / 2 + 1, top ? BY + 1 : BY + BH / 2 + 4, PW - 2, BH / 2 - 5);
      }
    }

    // Dice.
    const shownDice = phase === 'opening' ? [opening[0], opening[1]] : rolled;
    if (shownDice.length) {
      const size = 38;
      const doubles = rolled.length === 2 && rolled[0] === rolled[1] && phase !== 'opening';
      const faces = doubles ? [rolled[0]!, rolled[0]!, rolled[0]!, rolled[0]!] : shownDice;
      const sz = doubles ? 28 : size;
      const total = faces.length * sz + (faces.length - 1) * 6;
      const x0 = W / 2 - total / 2;
      faces.forEach((v, k) => {
        const face = tumble > 0 ? 1 + Math.floor(rng() * 6) : v;
        const side: Side = phase === 'opening' ? (k === 0 ? WHITE : BLACK) : st.turn;
        // Dice already used dim: the first (total − remaining) of each value.
        let used = false;
        if (phase !== 'opening' && tumble <= 0) {
          const total = faces.filter((d) => d === v).length;
          const left = dice.filter((d) => d === v).length;
          const nth = faces.slice(0, k + 1).filter((d) => d === v).length;
          used = nth <= total - left;
        }
        drawDie(g, x0 + k * (sz + 6), UNDO.y + (UNDO.h - sz) / 2, sz, face, side, used);
      });
    }
    const myMove = phase === 'move' && human(st.turn);
    drawButton(g, UNDO, S.undo, { state: myMove && history.length && !anim ? 'normal' : 'disabled', key: '0', font: '700 16px system-ui, sans-serif' });
    if (phase === 'roll') drawButton(g, MAIN, S.roll, { state: 'selected', key: '1', font: '700 16px system-ui, sans-serif' });
    else drawButton(g, MAIN, S.doneBtn, { state: myMove && !steps.length && tumble <= 0 && !anim && history.length ? 'selected' : 'disabled', key: '1', font: '700 16px system-ui, sans-serif' });

    g.fillStyle = palette.muted;
    g.font = '12px system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText(opp.vsCpu ? S.legend : S.legend2p, W / 2, H - 16);
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    opp = toOpponent(ctx.variant());
    st = newState();
    do opening = [rollDie(rng), rollDie(rng)];
    while (opening[0] === opening[1]);
    phase = 'opening';
    timer = 1.8;
    rolled = [];
    dice = [];
    steps = [];
    sel = -1;
    history = [];
    anim = null;
    queue = [];
    tumble = 0;
    tumbleThen = false;
    score = 0;
    endT = -1;
    cursor = 1;
    tapper.cancel();
    const first = opening[0] > opening[1] ? WHITE : BLACK;
    say(opp.vsCpu ? (first === WHITE ? S.youStart : S.cpuStarts) : S.sideStarts(first), 1.8);
    ctx.onScore(0);
    status();
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    (window as unknown as { __backgammon?: () => { st: State; dice: number[]; phase: Phase; steps: Step[] } }).__backgammon = () => ({ st, dice, phase, steps });
  }

  /** Keyboard cursor: left/right along the screen row, through the bar and to the tray. */
  const moveCursor = (dir: 'up' | 'down' | 'left' | 'right') => {
    if (dir === 'up' || dir === 'down') {
      if (cursor >= 1 && cursor <= 24) cursor = 25 - cursor;
      return;
    }
    const top = cursor >= 13 && cursor <= 24 ? true : cursor >= 1 && cursor <= 12 ? false : st.turn === BLACK;
    // Screen order along a row: cols 0–5, bar, cols 6–11, tray.
    const row: number[] = [];
    for (let c = 0; c < 12; c++) {
      if (c === 6) row.push(BAR);
      row.push(top ? c + 13 : 12 - c);
    }
    row.push(OFF);
    const k = row.indexOf(cursor);
    cursor = row[Math.max(0, Math.min(row.length - 1, (k < 0 ? 6 : k) + (dir === 'left' ? -1 : 1)))]!;
  };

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
        if (!human(st.turn) || phase === 'over' || phase === 'opening') return;
        if (hit(MAIN, x, y)) return mainButton();
        if (hit(UNDO, x, y)) return undo();
        const s = slotAt(x, y);
        if (s !== null) {
          cursor = s;
          tapSlot(s);
        }
        return;
      }
      if (!human(st.turn) || phase === 'over' || phase === 'opening') return;
      if (a.type === 'direction' && a.pressed) {
        keyboard = true;
        moveCursor(a.dir);
      } else if (a.type === 'primary') {
        if (phase === 'roll' || (phase === 'move' && !steps.length)) mainButton();
        else if (keyboard) tapSlot(cursor);
        keyboard = true;
      } else if (a.type === 'digit') {
        if (a.value === 1) mainButton();
        else if (a.value === 0) undo();
      }
    },
    dispose: () => loop.stop(),
  };
}
