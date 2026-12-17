import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { createTapper, hit, nextFocus, text, wrapText, type Btn } from '../shared/ui';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { STRINGS } from './strings';
import {
  cell, cycle, decode, designLevel, encode, erase, firstOf, insert, isOpen, LEVELS, makeLevel, newDesign, newProgress, run, size, SIZE, starsFor, totalStars, unlocked, worldOf, WORLDS,
  type At, type Cond, type Cursor, type Design, type Kind, type Level, type List, type Program, type Progress, type Run, type Tile, type Token,
} from './logic';

const W = 360;
const H = 640;
const SAVE = 'beetle-code:progress';
const DRAFT = 'beetle-code:design';
const U = 37;
const BX = (W - U * SIZE) / 2;
const BY = 66;
const CHIP = 34;
/** Chip widths: a closing bracket is narrow, a loop or question is wide. */
const widthOf = (t: Token) => (t.k === 'end' ? 18 : isOpen(t) ? 50 : CHIP);
const MAX_TOKENS = 16;
const PROGRAM_Y = 352;
const FONT = 'system-ui, sans-serif';
const COLOURS: Record<Kind, string> = { F: '#2563eb', L: '#7c3aed', R: '#7c3aed', rep: '#b45309', until: '#be185d', if: '#0f766e', P: '#a16207', end: '#475569' };
const ICONS: Record<Cond, string> = { wall: '▲✕', left: '◀', right: '▶', flower: '✿' };

interface Hot extends Btn {
  id: string;
  label: string;
  on: () => void;
  off?: boolean;
  fill?: string;
  /** Drawn elsewhere (a garden tile or a program chip). */
  bare?: boolean;
}
type Mode = { kind: 'level'; lv: number } | { kind: 'mine' } | { kind: 'theirs'; design: Design; par: number };
const TOOLS = ['grass', 'hedge', 'leaf', 'flower', 'beetle'] as const;

export default function createBeetleCode(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  let pr: Progress = newProgress();
  let draft: Design = newDesign();
  let screen: 'map' | 'play' | 'edit' = 'map';
  let mode: Mode = { kind: 'level', lv: 0 };
  let level: Level = makeLevel(0);
  let prog: Program = { main: [], star: [] };
  /** Programs written this session, so leaving a level doesn't lose one. */
  const kept = new Map<number, Program>();
  let cur: Cursor = { list: 'main', i: 0 };
  let hints = 0;
  let hintOpen = false;
  let trace: Run | null = null;
  let at = -1;
  let t = 0;
  let fast = false;
  let fail: { list: List; i: number } | null = null;
  let failT = 0;
  let wonT = -1;
  let won = 0;
  let worldDone = false;
  let eaten = new Set<number>();
  let tool: (typeof TOOLS)[number] = 'grass';
  /** Blocks used when the builder solved the current design; 0 until then. */
  let proof = 0;
  let toast = { text: '', t: 0 };
  let time = 0;
  let focus = 'run';
  let kb = false;
  let ended = false;
  let lastStatus = '';
  const tapper = createTapper(18);
  const snd = () => ctx.settings.sound;
  const say = (s: string, secs = 2.6) => (toast = { text: s, t: secs });
  const save = () => {
    writeJSON(SAVE, pr);
    writeJSON(DRAFT, draft);
  };
  const score = () => totalStars(pr) * 10;
  const status = () => {
    ctx.onScore(score());
    const st = mode.kind === 'level' ? S.status(mode.lv + 1, totalStars(pr)) : mode.kind === 'mine' ? S.mine : S.theirs;
    if (st !== lastStatus) ctx.onStatus?.((lastStatus = st));
  };

  const open = (m: Mode) => {
    if (mode.kind === 'level' && screen === 'play') kept.set(mode.lv, prog);
    const same = mode.kind === m.kind && m.kind === 'mine';
    mode = m;
    level = m.kind === 'level' ? makeLevel(m.lv) : designLevel(m.kind === 'mine' ? draft : m.design);
    if (m.kind === 'level') {
      pr.current = m.lv;
      prog = kept.get(m.lv) ?? { main: [], star: [] };
    } else if (!same) prog = { main: [], star: [] };
    cur = { list: 'main', i: prog.main.length };
    screen = 'play';
    hints = 0;
    focus = 'run';
    toast.t = 0;
    stop();
    save();
  };
  const stop = () => {
    trace = null;
    at = -1;
    t = 0;
    fail = null;
    wonT = -1;
    eaten = new Set();
  };
  const go = () => {
    if (trace) return stop();
    if (!prog.main.length) return say(S.empty);
    stop();
    trace = run(level, prog);
  };

  const finishRun = () => {
    if (!trace) return;
    if (trace.end === 'won') {
      wonT = 0;
      const n = size(prog);
      haptic(ctx.settings.vibration, [20, 40, 20]);
      tune = [523, 659, 784, 1047].map((note, k) => ({ note, wait: k * 0.11 }));
      if (mode.kind === 'level') {
        won = starsFor(n, level.par);
        const first = pr.stars[mode.lv] === 0;
        pr.stars[mode.lv] = Math.max(pr.stars[mode.lv]!, won);
        const w = worldOf(mode.lv);
        const from = firstOf(w);
        worldDone = first && pr.stars.slice(from, from + WORLDS[w]!).every((x) => x > 0);
      } else {
        won = mode.kind === 'theirs' ? starsFor(n, mode.par) : 3;
        if (mode.kind === 'mine') {
          proof = proof ? Math.min(proof, n) : n;
          say(S.ready);
        }
      }
      focus = 'next';
      save();
      return;
    }
    const last = trace.steps.at(-1);
    if (trace.end === 'bump' && last) fail = { list: last.list, i: last.i };
    say(S[trace.end]);
    beep(snd(), 150, 180, 'sawtooth', 0.04);
    haptic(ctx.settings.vibration, 40);
    failT = 1.1;
  };
  /** Notes of the winning tune, played from update() so pausing can't leave one behind. */
  let tune: { note: number; wait: number }[] = [];

  const addBlock = (k: Kind) => {
    if (trace) stop();
    const list = prog[cur.list];
    const t: Token = k === 'rep' ? { k, n: 3 } : k === 'if' ? { k, c: level.conds[0]! } : { k };
    if (list.length + (isOpen(t) ? 2 : 1) > MAX_TOKENS) return say(S.full);
    fail = null;
    cur = insert(prog, cur, t);
    beep(snd(), 440 + list.length * 20, 40, 'triangle', 0.03);
  };
  const del = () => {
    if (trace) stop();
    fail = null;
    cur = erase(prog, cur);
    beep(snd(), 260, 40, 'triangle', 0.03);
  };
  const tapChip = (list: List, i: number) => {
    if (trace) stop();
    const tok = prog[list][i]!;
    if (cur.list === list && cur.i === i + 1) cycle(tok, level.conds);
    cur = { list, i: i + 1 };
    beep(snd(), 520, 25, 'sine', 0.025);
  };
  const moveCursor = (d: number) => {
    const i = cur.i + d;
    if (i >= 0 && i <= prog[cur.list].length) cur = { ...cur, i };
    else if (level.blocks.includes('P')) cur = d > 0 ? { list: cur.list === 'main' ? 'star' : 'main', i: 0 } : otherEnd();
  };
  const otherEnd = (): Cursor => {
    const list: List = cur.list === 'main' ? 'star' : 'main';
    return { list, i: prog[list].length };
  };

  const finishWorld = () => {
    if (ended) return;
    ended = true;
    ctx.onShareText?.(S.shareScore(totalStars(pr), pr.stars.filter((s) => s > 0).length));
    if (mode.kind === 'level') pr.current = Math.min(LEVELS - 1, mode.lv + 1);
    screen = 'map';
    save();
    loop.stop();
    render();
    ctx.onGameOver(score());
  };

  const share = () => {
    if (!proof) return say(S.needSolve);
    void ctx.shareCreation?.(S.shareLevel(proof), encode(draft, proof)).then((r) => {
      if (r === 'copied') say(S.copied);
      if (r === 'failed') say(S.shareFailed);
      if (!loop.running) render();
    });
  };
  const paint = (c: number) => {
    const here = cell(draft.start.x, draft.start.y);
    if (tool === 'beetle' || c === here) {
      if (c === here) draft.start.dir = (draft.start.dir + 1) % 4;
      else draft.start = { ...draft.start, x: c % SIZE, y: Math.floor(c / SIZE) };
      const under = draft.tiles[c];
      if (under === 'hedge' || under === 'leaf') draft.tiles[c] = 'grass';
    } else draft.tiles[c] = tool as Tile;
    proof = 0;
    beep(snd(), 400, 25, 'sine', 0.03);
    save();
  };

  // ---- what can be pressed -------------------------------------------------
  const chipsAt = (list: List): { x: number; y: number; t: Token; i: number }[] => {
    let x = 12;
    let y = list === 'main' ? PROGRAM_Y : PROGRAM_Y + 92;
    return prog[list].map((t, i) => {
      const w = widthOf(t);
      if (x + w > W - 12) {
        x = 12;
        y += CHIP + 4;
      }
      const c = { x, y, t, i };
      x += w + 3;
      return c;
    });
  };

  const buttons = (): Hot[] => {
    const out: Hot[] = [];
    const add = (id: string, x: number, y: number, w: number, h: number, label: string, on: () => void, more: Partial<Hot> = {}) => out.push({ id, x, y, w, h, label, on, ...more });
    if (screen === 'map') {
      let y = 44;
      for (let w = 0; w < WORLDS.length; w++) {
        for (let k = 0; k < WORLDS[w]!; k++) {
          const lv = firstOf(w) + k;
          add(`lv${lv}`, 12 + (k % 6) * 57, y + 24 + Math.floor(k / 6) * 50, 51, 44, String(lv + 1), () => (unlocked(pr, lv) ? open({ kind: 'level', lv }) : say(S.locked)), { bare: true });
        }
        y += 134;
      }
      add('build', 12, H - 58, W - 24, 46, `✎ ${S.build}`, () => ((screen = 'edit'), (focus = 'test')), { fill: '#7c3aed' });
      return out;
    }
    if (screen === 'edit') {
      for (let c = 0; c < SIZE * SIZE; c++) add(`c${c}`, BX + (c % SIZE) * U, BY + Math.floor(c / SIZE) * U, U, U, '', () => paint(c), { bare: true });
      TOOLS.forEach((k, i) => add(k, 10 + i * 69, 400, 64, 64, S.tools[k], () => (tool = k), { bare: true }));
      add('test', 12, 496, W - 24, 52, S.test, () => (draft.tiles.includes('leaf') ? open({ kind: 'mine' }) : say(S.needLeaf)), { fill: '#16a34a' });
      add('map', 12, 576, 162, 48, S.map, () => ((screen = 'map'), (focus = 'build')));
      if (ctx.shareCreation) add('share', 186, 576, 162, 48, S.share, share, { off: !proof });
      return out;
    }
    if (wonT >= 0) {
      const lv = mode.kind === 'level' ? mode.lv : -1;
      if (mode.kind === 'level') {
        const last = lv === LEVELS - 1;
        add('next', 60, 372, W - 120, 52, worldDone || last ? S.finish : S.next, () => (worldDone || last ? finishWorld() : open({ kind: 'level', lv: lv + 1 })), { fill: '#16a34a' });
        add('again', 60, 434, W - 120, 46, S.again, stop);
      } else if (mode.kind === 'mine') {
        if (ctx.shareCreation) add('next', 60, 372, W - 120, 52, S.share, share, { fill: '#16a34a' });
        add('again', 60, 434, W - 120, 46, S.edit, () => (stop(), (screen = 'edit'), (focus = 'test')));
      } else {
        add('next', 60, 372, W - 120, 52, S.map, () => (stop(), (screen = 'map'), (focus = `lv${pr.current}`)), { fill: '#16a34a' });
        add('again', 60, 434, W - 120, 46, S.again, stop);
      }
      return out;
    }
    for (const list of ['main', 'star'] as const) {
      if (list === 'star' && !level.blocks.includes('P')) continue;
      add(`row-${list}`, 6, (list === 'main' ? PROGRAM_Y : PROGRAM_Y + 92) - 20, W - 12, 90, '', () => (cur = { list, i: prog[list].length }), { bare: true });
      for (const c of chipsAt(list)) add(`${list}${c.i}`, c.x - 1, c.y - 2, widthOf(c.t) + 2, CHIP + 4, '', () => tapChip(list, c.i), { bare: true });
    }
    const n = level.blocks.length;
    const bw = Math.min(58, (W - 20 - (n - 1) * 5) / n);
    const x0 = (W - n * bw - (n - 1) * 5) / 2;
    level.blocks.forEach((k, i) => add(`b${i}`, x0 + i * (bw + 5), 536, bw, 44, '', () => addBlock(k), { bare: true }));
    add('map', 8, 588, 76, 46, mode.kind === 'mine' ? S.edit : S.map, () => (stop(), (screen = mode.kind === 'mine' ? 'edit' : 'map'), (focus = mode.kind === 'level' ? `lv${mode.lv}` : 'test')));
    if (mode.kind === 'level') add('hint', 88, 588, 76, 46, S.hint, () => (stop(), hints++, (hintOpen = true)));
    else add('clear', 88, 588, 76, 46, S.clear, () => (stop(), (prog = { main: [], star: [] }), (cur = { list: 'main', i: 0 })));
    add('del', 168, 588, 54, 46, '⌫', del, { off: cur.i === 0 });
    add('fast', 226, 588, 36, 46, fast ? '3×' : '1×', () => (fast = !fast));
    add('run', 266, 588, 86, 46, trace ? S.stop : S.run, go, { fill: trace ? '#b91c1c' : '#16a34a' });
    return out;
  };

  // ---- drawing -------------------------------------------------------------
  type G = CanvasRenderingContext2D;
  const box = (g: G, x: number, y: number, w: number, h: number, r: number, fill: string, edge?: string, lw = 1.5) => {
    g.fillStyle = fill;
    roundRectPath(g, x, y, w, h, r);
    g.fill();
    if (edge) {
      g.strokeStyle = edge;
      g.lineWidth = lw;
      g.stroke();
    }
  };
  const fit = (g: G, s: string, x: number, y: number, max: number, px: number, col: string, weight = 800) => {
    g.font = `${weight} ${px}px ${FONT}`;
    const w = g.measureText(s).width;
    text(g, s, x, y, `${weight} ${w > max ? Math.max(9, (px * max) / w) : px}px ${FONT}`, col);
  };
  const leaf = (g: G, x: number, y: number, s: number) => {
    g.save();
    g.translate(x, y);
    g.rotate(-0.6);
    g.fillStyle = '#15803d';
    g.strokeStyle = '#f0fdf4';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(-s, 0);
    g.quadraticCurveTo(0, -s * 0.95, s, 0);
    g.quadraticCurveTo(0, s * 0.95, -s, 0);
    g.fill();
    g.stroke();
    g.beginPath();
    g.moveTo(-s * 1.25, 0);
    g.lineTo(s * 0.5, 0);
    g.stroke();
    g.restore();
  };
  const flower = (g: G, x: number, y: number, s: number) => {
    g.fillStyle = '#f9a8d4';
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2 - Math.PI / 2;
      g.beginPath();
      g.arc(x + Math.cos(a) * s * 0.55, y + Math.sin(a) * s * 0.55, s * 0.45, 0, 7);
      g.fill();
    }
    g.fillStyle = '#facc15';
    g.beginPath();
    g.arc(x, y, s * 0.35, 0, 7);
    g.fill();
  };
  const beetle = (g: G, x: number, y: number, angle: number, s: number, walk: number) => {
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    g.strokeStyle = '#111827';
    g.lineWidth = 2;
    for (const side of [-1, 1])
      for (let k = -1; k <= 1; k++) {
        const sw = Math.sin(walk * 9 + k * 2 + side) * 2;
        g.beginPath();
        g.moveTo(side * s * 0.5, k * s * 0.45);
        g.lineTo(side * s * 0.95, k * s * 0.55 + sw);
        g.stroke();
      }
    g.beginPath();
    g.moveTo(-s * 0.2, -s * 0.9);
    g.lineTo(-s * 0.4, -s * 1.25);
    g.moveTo(s * 0.2, -s * 0.9);
    g.lineTo(s * 0.4, -s * 1.25);
    g.stroke();
    g.fillStyle = '#111827';
    g.beginPath();
    g.arc(0, -s * 0.7, s * 0.4, 0, 7);
    g.fill();
    g.fillStyle = '#dc2626';
    g.strokeStyle = '#450a0a';
    g.beginPath();
    g.ellipse(0, s * 0.1, s * 0.68, s * 0.82, 0, 0, 7);
    g.fill();
    g.stroke();
    g.beginPath();
    g.moveTo(0, -s * 0.7);
    g.lineTo(0, s * 0.9);
    g.stroke();
    g.fillStyle = '#450a0a';
    for (const [dx, dy] of [[-0.32, -0.15], [0.32, -0.15], [-0.3, 0.42], [0.3, 0.42]] as const) {
      g.beginPath();
      g.arc(dx * s, dy * s, s * 0.13, 0, 7);
      g.fill();
    }
    g.fillStyle = '#fff';
    g.beginPath();
    g.arc(-s * 0.17, -s * 0.82, s * 0.1, 0, 7);
    g.arc(s * 0.17, -s * 0.82, s * 0.1, 0, 7);
    g.fill();
    g.restore();
  };

  const garden = (g: G, l: Level) => {
    box(g, BX - 6, BY - 6, U * SIZE + 12, U * SIZE + 12, 12, '#052e16', '#166534', 2);
    for (let c = 0; c < SIZE * SIZE; c++) {
      const x = BX + (c % SIZE) * U;
      const y = BY + Math.floor(c / SIZE) * U;
      const cx = x + U / 2;
      const cy = y + U / 2;
      if (l.open.has(c)) {
        box(g, x + 1, y + 1, U - 2, U - 2, 5, (c + Math.floor(c / SIZE)) % 2 ? '#a3e635' : '#bef264');
        if (l.flowers.has(c)) flower(g, cx, cy, 10);
        if (l.leaves.includes(c) && !eaten.has(c)) leaf(g, cx, cy, 11 + (ctx.settings.reducedMotion ? 0 : Math.sin(time * 3 + c)));
      } else {
        box(g, x + 2, y + 3, U - 4, U - 5, 10, '#14532d');
        box(g, x + 4, y + 4, U - 8, U - 12, 9, '#166534');
        g.fillStyle = '#22863f';
        for (const [dx, dy] of [[-7, -5], [5, -7], [0, 3]] as const) {
          g.beginPath();
          g.arc(cx + dx, cy + dy, 3, 0, 7);
          g.fill();
        }
      }
    }
  };
  const putBeetle = (g: G, l: Level) => {
    let from: At = l.start;
    let to: At = l.start;
    let e = 1;
    if (trace && at >= 0) {
      to = trace.steps[Math.min(at, trace.steps.length - 1)]?.at ?? l.start;
      from = at > 0 ? trace.steps[at - 1]!.at : l.start;
      e = ctx.settings.reducedMotion ? 1 : Math.min(1, t);
    }
    let turn = to.dir - from.dir;
    if (turn === 3) turn = -1;
    if (turn === -3) turn = 1;
    const st = trace?.steps[at];
    const nudge = st?.what === 'bump' && !ctx.settings.reducedMotion ? Math.sin(Math.min(1, t) * Math.PI) * 0.3 : 0;
    const x = from.x + (to.x - from.x) * e + [0, 1, 0, -1][to.dir]! * nudge;
    const y = from.y + (to.y - from.y) * e + [-1, 0, 1, 0][to.dir]! * nudge;
    beetle(g, BX + (x + 0.5) * U, BY + (y + 0.5) * U, ((from.dir + turn * e) * Math.PI) / 2, 12, trace ? time : 0);
  };

  /** One block, as a labelled coloured tile: shape and symbol both tell it apart, not colour alone. */
  const chip = (g: G, tok: Token, x: number, y: number, w: number, h: number, edge?: string) => {
    box(g, x, y, w, h, 8, COLOURS[tok.k], edge ?? 'rgba(255,255,255,0.25)', edge ? 3 : 1);
    const cx = x + w / 2;
    const cy = y + h / 2 + 1;
    const big = `900 18px ${FONT}`;
    if (tok.k === 'F') {
      g.fillStyle = '#fff';
      g.beginPath();
      g.moveTo(cx, cy - 9);
      g.lineTo(cx + 9, cy + 6);
      g.lineTo(cx - 9, cy + 6);
      g.fill();
    } else if (tok.k === 'L' || tok.k === 'R') {
      const m = tok.k === 'L' ? -1 : 1;
      g.strokeStyle = g.fillStyle = '#fff';
      g.lineWidth = 3.5;
      g.beginPath();
      g.moveTo(cx - m * 6, cy + 9);
      g.lineTo(cx - m * 6, cy);
      g.quadraticCurveTo(cx - m * 6, cy - 4, cx - m * 1, cy - 4);
      g.lineTo(cx + m * 3, cy - 4);
      g.stroke();
      g.beginPath();
      g.moveTo(cx + m * 10, cy - 4);
      g.lineTo(cx + m * 2, cy - 11);
      g.lineTo(cx + m * 2, cy + 3);
      g.fill();
    } else if (tok.k === 'rep') text(g, `↻${tok.n}`, cx, cy, big, '#fff');
    else if (tok.k === 'until') text(g, '∞', cx, cy, `900 24px ${FONT}`, '#fff');
    else if (tok.k === 'if') text(g, `?${ICONS[tok.c]}`, cx, cy, `900 ${tok.c === 'wall' ? 14 : 17}px ${FONT}`, '#fff');
    else if (tok.k === 'P') text(g, '★', cx, cy, big, '#fef08a');
    else text(g, ']', cx, cy, big, '#fff');
  };

  const drawProgram = (g: G, list: List) => {
    const two = level.blocks.includes('P');
    const y0 = (list === 'main' ? PROGRAM_Y : PROGRAM_Y + 92) - 20;
    box(g, 6, y0, W - 12, two ? 88 : 152, 10, list === 'main' ? '#0f2a1b' : '#2a220a', cur.list === list ? '#bef264' : 'rgba(255,255,255,0.15)');
    text(g, list === 'main' ? S.main : S.star, 14, y0 + 10, `800 10px ${FONT}`, list === 'main' ? '#bef264' : '#fde047', 'left');
    const chips = chipsAt(list);
    const step = trace?.steps[at];
    // A line above everything inside a loop or question, deeper ones higher up.
    const opens: number[] = [];
    for (const c of chips) {
      if (c.t.k === 'end') opens.pop();
      const live = step?.list === list && step.i === c.i;
      const bad = fail?.list === list && fail.i === c.i;
      chip(g, c.t, c.x, c.y, widthOf(c.t), CHIP, bad ? '#ef4444' : live ? '#fff' : undefined);
      if (bad) text(g, '✕', c.x + widthOf(c.t) - 3, c.y + 2, `900 14px ${FONT}`, '#fecaca');
      if (opens.length) {
        g.fillStyle = '#fbbf24';
        g.fillRect(c.x - 3, c.y + CHIP + 1, widthOf(c.t) + 3, opens.length > 1 ? 3 : 2);
      }
      if (isOpen(c.t)) opens.push(c.i);
    }
    if (cur.list === list && !trace) {
      const before = chips[cur.i - 1];
      const after = chips[cur.i];
      const cx = before ? before.x + widthOf(before.t) + 1 : 10;
      const cy = before ? before.y : (after?.y ?? (list === 'main' ? PROGRAM_Y : PROGRAM_Y + 92));
      if (ctx.settings.reducedMotion || time % 1 < 0.65) {
        g.fillStyle = '#fff';
        g.fillRect(Math.min(W - 10, cx) - 1, cy - 2, 3, CHIP + 4);
      }
    }
  };

  /** What the block before the cursor does, in words. */
  const explain = (): string => {
    const tok = prog[cur.list][cur.i - 1];
    if (!tok) return mode.kind === 'level' ? (S.tips[mode.lv] ?? S.empty) : S.empty;
    if (tok.k === 'rep') return S.rep(tok.n);
    if (tok.k === 'if') return S.ask[tok.c];
    return S.say[tok.k];
  };

  const drawPlay = (g: G) => {
    fit(g, mode.kind === 'level' ? S.level(mode.lv + 1) : mode.kind === 'mine' ? S.mine : S.theirs, 74, 24, 130, 17, '#fff');
    fit(g, mode.kind === 'mine' ? S.used(size(prog)) : S.blocks(size(prog), mode.kind === 'theirs' ? mode.par : level.par), W - 92, 24, 165, 13, '#fde047');
    garden(g, level);
    putBeetle(g, level);
    if (hintOpen && mode.kind === 'level') {
      const s = level.solution;
      const shown: (Token | '|')[] = [...s.main, ...(s.star.length ? (['|'] as const) : []), ...s.star].slice(0, hints * 2);
      box(g, 20, BY + 70, W - 40, 88, 12, 'rgba(5,30,15,0.94)', '#fde047');
      fit(g, S.hintText, W / 2, BY + 86, W - 60, 13, '#fde047');
      let x = 30;
      let y = BY + 100;
      for (const tok of shown) {
        const w = tok === '|' ? 12 : widthOf(tok) * 0.72;
        if (x + w > W - 28) {
          x = 30;
          y += 28;
        }
        if (tok === '|') text(g, '★', x + 5, y + 12, `900 13px ${FONT}`, '#fde047');
        else {
          g.save();
          g.translate(x, y);
          g.scale(0.72, 0.72);
          chip(g, tok, 0, 0, widthOf(tok), CHIP);
          g.restore();
        }
        x += w + 3;
      }
    }
    drawProgram(g, 'main');
    if (level.blocks.includes('P')) drawProgram(g, 'star');
    g.font = `700 12px ${FONT}`;
    fit(g, explain(), W / 2, 525, W - 24, 12.5, '#dcfce7', 700);
  };

  const drawMap = (g: G, list: Hot[]) => {
    fit(g, `★ ${totalStars(pr)}/${LEVELS * 3}`, W / 2, 22, 200, 16, '#fde047');
    for (let w = 0; w < WORLDS.length; w++) text(g, `${w + 1} · ${S.worlds[w]!}`, 14, 56 + w * 134, `800 14px ${FONT}`, '#dcfce7', 'left');
    for (const b of list) {
      if (!b.id.startsWith('lv')) continue;
      const lv = Number(b.id.slice(2));
      const on = unlocked(pr, lv);
      const n = pr.stars[lv]!;
      box(g, b.x, b.y, b.w, b.h, 10, n ? '#15803d' : on ? '#4d7c0f' : '#1c3326', lv === pr.current ? '#fde047' : 'rgba(255,255,255,0.2)', lv === pr.current ? 3 : 1);
      text(g, on ? b.label : '🔒', b.x + b.w / 2, b.y + (n ? 15 : b.h / 2), `800 ${on ? 16 : 13}px ${FONT}`, '#fff');
      if (n) text(g, '★'.repeat(n) + '☆'.repeat(3 - n), b.x + b.w / 2, b.y + 33, `700 12px ${FONT}`, '#fde047');
    }
  };

  const drawEdit = (g: G, list: Hot[]) => {
    fit(g, S.build, W / 2, 24, W - 120, 18, '#fff');
    const l = designLevel(draft);
    eaten = new Set();
    garden(g, l);
    beetle(g, BX + (draft.start.x + 0.5) * U, BY + (draft.start.y + 0.5) * U, (draft.start.dir * Math.PI) / 2, 12, 0);
    g.font = `600 12.5px ${FONT}`;
    g.fillStyle = '#dcfce7';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    wrapText(g, S.editHint, W / 2, 354, W - 40, 17);
    for (const b of list) {
      const k = TOOLS.find((x) => x === b.id);
      if (!k) continue;
      box(g, b.x, b.y, b.w, b.h, 10, k === 'hedge' ? '#14532d' : k === 'beetle' ? '#334155' : '#4d7c0f', tool === k ? '#fde047' : 'rgba(255,255,255,0.2)', tool === k ? 3.5 : 1);
      const cx = b.x + b.w / 2;
      if (k === 'leaf') leaf(g, cx, b.y + 25, 12);
      if (k === 'flower') flower(g, cx, b.y + 25, 12);
      if (k === 'beetle') beetle(g, cx, b.y + 26, 0, 12, 0);
      if (k === 'hedge') box(g, cx - 13, b.y + 12, 26, 24, 8, '#22863f');
      if (k === 'grass') box(g, cx - 13, b.y + 12, 26, 24, 5, '#bef264');
      fit(g, b.label, cx, b.y + 52, b.w - 8, 12, '#fff', 700);
    }
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#14532d');
    bg.addColorStop(1, '#052e16');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    const list = buttons();
    if (screen === 'map') drawMap(g, list);
    else if (screen === 'edit') drawEdit(g, list);
    else {
      drawPlay(g);
      if (wonT >= 0) {
        g.fillStyle = 'rgba(3,20,10,0.72)';
        g.fillRect(0, 0, W, H);
        box(g, 36, 196, W - 72, 304, 18, '#14532d', '#bef264', 2);
        fit(g, S.solved, W / 2, 234, W - 100, 22, '#fff');
        for (let k = 0; k < 3; k++) text(g, k < won ? '★' : '☆', W / 2 + (k - 1) * 52, 284, `900 42px ${FONT}`, k < won && (ctx.settings.reducedMotion || wonT > 0.15 + k * 0.18) ? '#fde047' : '#3f6212');
        fit(g, mode.kind === 'mine' ? S.used(size(prog)) : S.blocks(size(prog), mode.kind === 'theirs' ? mode.par : level.par), W / 2, 336, W - 100, 15, '#dcfce7');
      } else
        level.blocks.forEach((k, i) => {
          const b = list.find((x) => x.id === `b${i}`)!;
          chip(g, k === 'rep' ? { k, n: 3 } : k === 'if' ? { k, c: level.conds[0]! } : { k }, b.x, b.y, b.w, b.h);
          text(g, String(i + 1), b.x + 7, b.y + 9, `700 9px ${FONT}`, 'rgba(255,255,255,0.8)');
        });
    }
    for (const b of list) {
      if (!b.bare) {
        box(g, b.x, b.y, b.w, b.h, 11, b.off ? '#1c3326' : (b.fill ?? '#166534'), 'rgba(255,255,255,0.25)');
        fit(g, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, b.w - 10, 15, b.off ? '#86a893' : '#fff');
      }
      if (kb && b.id === focus) {
        g.strokeStyle = '#fbbf24';
        g.lineWidth = 3;
        roundRectPath(g, b.x - 2, b.y - 2, b.w + 4, b.h + 4, 11);
        g.stroke();
      }
    }
    if (toast.t > 0) {
      const y = screen === 'play' ? BY + U * SIZE - 34 : 478;
      box(g, 24, y, W - 48, 36, 10, 'rgba(2,12,6,0.95)', '#fde047');
      fit(g, toast.text, W / 2, y + 19, W - 66, 13.5, '#fff', 700);
    }
  };

  // ---- time ----------------------------------------------------------------
  const update = (dt: number) => {
    time += dt;
    toast.t = Math.max(0, toast.t - dt);
    tune = tune.filter((n) => {
      n.wait -= dt;
      if (n.wait <= 0) beep(snd(), n.note, 130, 'triangle', 0.05);
      return n.wait > 0;
    });
    if (wonT >= 0) wonT += dt;
    else if (trace && failT > 0) {
      failT -= dt;
      if (failT <= 0) {
        const bad = fail;
        stop();
        fail = bad;
      }
    } else if (trace) {
      const st = trace.steps[at];
      t += dt * (fast ? 9 : 3) * (st?.what === 'check' ? 2 : 1);
      if (at < 0 || t >= 1) {
        if (st?.ate !== undefined) {
          eaten.add(st.ate);
          beep(snd(), 880, 70, 'sine', 0.05);
          haptic(ctx.settings.vibration, 10);
        }
        if (at >= trace.steps.length - 1) finishRun();
        else {
          at++;
          t = 0;
          if (trace.steps[at]!.what !== 'check') beep(snd(), trace.steps[at]!.what === 'turn' ? 300 : 220, 25, 'triangle', 0.02);
        }
      }
    }
    status();
  };
  const loop = createLoop(update, render, 1 / 60);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    const saved = readJSON<Progress | null>(SAVE, null);
    pr = saved && Array.isArray(saved.stars) && saved.stars.length === LEVELS && saved.current >= 0 && saved.current < LEVELS ? saved : newProgress();
    const d = readJSON<Design | null>(DRAFT, null);
    // Only a draft that still makes sense is used.
    draft = d && Array.isArray(d.tiles) && d.tiles.length === SIZE * SIZE && d.start && d.tiles[cell(d.start.x, d.start.y)] ? d : newDesign();
    stop();
    tune = [];
    ended = false;
    worldDone = false;
    proof = 0;
    lastStatus = '';
    screen = 'map';
    focus = `lv${pr.current}`;
    mode = { kind: 'level', lv: pr.current };
    if (ctx.shared) {
      const got = decode(ctx.shared);
      if (got) open({ kind: 'theirs', ...got });
      else say(S.badLink, 5);
    }
    status();
    render();
  };
  reset();

  const pressId = (id: string) => {
    const b = buttons().find((x) => x.id === id);
    hintOpen = false; // any press puts the hint away
    if (!b || b.off) return;
    b.on();
    // A press can change the screen; keep the focus on something that exists.
    const now = buttons();
    if (!now.some((x) => x.id === focus)) focus = now.find((x) => !x.bare)?.id ?? now[0]!.id;
  };

  return {
    start: () => loop.start(),
    pause: () => {
      loop.stop();
      tapper.cancel();
      save();
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (!loop.running || ended) return;
      if (a.type === 'pointer') {
        kb = false;
        const tap = tapper.handle(a);
        if (!tap) return;
        if (hintOpen && tap.y < PROGRAM_Y - 20) return void (hintOpen = false);
        // Later buttons sit on top of earlier ones.
        const b = buttons().filter((x) => hit(x, tap.x, tap.y)).at(-1);
        if (b) pressId(b.id);
        return;
      }
      const playing = screen === 'play' && wonT < 0;
      if (a.type === 'direction' && a.pressed) {
        kb = true;
        const list = buttons().filter((b) => !b.id.startsWith('row-'));
        const i = list.findIndex((b) => b.id === focus);
        focus = list[nextFocus(list, Math.max(0, i), a.dir)]!.id;
      } else if (a.type === 'primary') {
        kb = true;
        pressId(focus);
      } else if (a.type === 'digit' && playing) {
        hintOpen = false;
        if (a.value === 0) del();
        else if (level.blocks[a.value - 1]) addBlock(level.blocks[a.value - 1]!);
      } else if (a.type === 'key' && playing) moveCursor(a.key === 'q' ? -1 : 1);
    },
    dispose: () => {
      loop.stop();
      save();
    },
  };
}
