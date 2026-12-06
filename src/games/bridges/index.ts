import type { Direction, Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { palette, prepareContext } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { createRng } from '../shared/math';
import { drawButton, hit, type Btn } from '../shared/ui';
import type { Difficulty } from '../shared/difficulty';
import { connected, counts, generate, points, solvedBy, type Puzzle } from './logic';
import { STRINGS } from './strings';

export const W = 360;
export const H = 560;
const GY = 56;
const HINT_BTN: Btn = { x: W / 2 - 60, y: H - 60, w: 120, h: 44 };

export default function createBridges(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const rng = createRng();
  let level: Difficulty = 'normal';
  let p: Puzzle = generate(level, rng);
  let bridges: number[] = [];
  let cell = 36;
  let gx = 0;
  let down: { x: number; y: number; island: number } | null = null;
  let sel = -1;
  let armed = false;
  let keyboard = false;
  let blockedEdge = -1;
  let blockedT = 0;
  let hints = 0;
  let time = 0;
  let done = false;
  let doneT = 0;
  let score = 0;

  const status = () => ctx.onStatus?.(S.status(level));
  const xy = (i: number) => ({ x: gx + p.islands[i]!.c * cell + cell / 2, y: GY + p.islands[i]!.r * cell + cell / 2 });
  const R = () => cell * 0.38;

  const islandAt = (x: number, y: number) => p.islands.findIndex((_, i) => Math.hypot(xy(i).x - x, xy(i).y - y) <= R() + 6);

  /** Edge from island i in a direction, or -1. */
  const edgeToward = (i: number, dir: Direction) =>
    p.edges.findIndex((e) => {
      if (e.a !== i && e.b !== i) return false;
      const o = e.a === i ? e.b : e.a;
      const s = p.islands[i]!;
      const t = p.islands[o]!;
      return dir === 'right' ? t.r === s.r && t.c > s.c : dir === 'left' ? t.r === s.r && t.c < s.c : dir === 'down' ? t.c === s.c && t.r > s.r : t.c === s.c && t.r < s.r;
    });

  /** The edge whose line passes nearest a point (between its islands). */
  const edgeNear = (x: number, y: number) => {
    let best = -1;
    let bestD = cell * 0.4;
    p.edges.forEach((e, k) => {
      const a = xy(e.a);
      const b = xy(e.b);
      const inside = e.horizontal ? x > a.x + R() && x < b.x - R() : y > a.y + R() && y < b.y - R();
      if (!inside) return;
      const d = e.horizontal ? Math.abs(y - a.y) : Math.abs(x - a.x);
      if (d < bestD) {
        bestD = d;
        best = k;
      }
    });
    return best;
  };

  const check = () => {
    if (done || !solvedBy(p, bridges)) return;
    done = true;
    doneT = 0;
    score = points(level, time, hints);
    ctx.onScore(score);
    beep(ctx.settings.sound, 988, 300, 'triangle', 0.045);
    haptic(ctx.settings.vibration, [20, 40, 20, 40, 40]);
  };

  const cycle = (k: number) => {
    if (k < 0 || done) return;
    const next = (bridges[k]! + 1) % 3;
    if (next && p.crossings.some(([x, y]) => (x === k && bridges[y]! > 0) || (y === k && bridges[x]! > 0))) {
      blockedEdge = k;
      blockedT = 0.6;
      beep(ctx.settings.sound, 160, 60, 'sawtooth', 0.03);
      return;
    }
    bridges[k] = next;
    beep(ctx.settings.sound, next === 0 ? 260 : next === 1 ? 440 : 560, 30, 'triangle', 0.03);
    check();
  };

  const hint = () => {
    if (done) return;
    const wrong = p.edges.flatMap((_, k) => (bridges[k] !== p.solution[k] ? [k] : []));
    if (!wrong.length) return;
    // Clear any blocking bridge first, then set the right count.
    const k = wrong[Math.floor(rng() * wrong.length)]!;
    for (const [x, y] of p.crossings) {
      if (x === k && p.solution[k]) bridges[y] = 0;
      if (y === k && p.solution[k]) bridges[x] = 0;
    }
    bridges[k] = p.solution[k]!;
    hints++;
    beep(ctx.settings.sound, 660, 60, 'triangle', 0.03);
    check();
  };

  /** Nearest island from `from` roughly in a direction. */
  const islandToward = (from: number, dir: Direction) => {
    const s = p.islands[from]!;
    let best = from;
    let bestScore = Infinity;
    p.islands.forEach((t, i) => {
      if (i === from) return;
      const dr = t.r - s.r;
      const dc = t.c - s.c;
      const along = dir === 'right' ? dc : dir === 'left' ? -dc : dir === 'down' ? dr : -dr;
      const across = dir === 'right' || dir === 'left' ? Math.abs(dr) : Math.abs(dc);
      if (along <= 0) return;
      const sc = along + across * 2;
      if (sc < bestScore) {
        bestScore = sc;
        best = i;
      }
    });
    return best;
  };

  const update = (dt: number) => {
    if (blockedT > 0) blockedT -= dt;
    if (!done) time += dt;
    else {
      doneT += dt;
      if (doneT > 1.8) {
        loop.stop();
        render();
        ctx.onShareText?.(S.share(level, Math.round(time), hints));
        ctx.onGameOver(score);
      }
    }
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    g.fillStyle = palette.bg;
    g.fillRect(0, 0, W, H);
    const n = p.n;

    g.textBaseline = 'middle';
    g.font = '800 16px ui-monospace, Menlo, monospace';
    g.textAlign = 'left';
    g.fillStyle = palette.text;
    const s = Math.floor(time);
    g.fillText(`${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, 16, 22);
    g.textAlign = 'right';
    g.fillStyle = palette.muted;
    g.font = '600 13px system-ui, sans-serif';
    g.fillText(S.hintsUsed(hints), W - 16, 22);
    g.textAlign = 'center';
    if (done) {
      g.fillStyle = palette.amber;
      g.font = '800 15px system-ui, sans-serif';
      g.fillText(S.solved, W / 2, 22);
    }

    // Faint grid dots.
    g.fillStyle = 'rgba(138,155,189,0.18)';
    for (let r = 0; r < n; r++)
      for (let c = 0; c < n; c++) {
        g.beginPath();
        g.arc(gx + c * cell + cell / 2, GY + r * cell + cell / 2, 1.6, 0, Math.PI * 2);
        g.fill();
      }

    // Bridges.
    const linked = connected(p.islands.length, p.edges, bridges);
    p.edges.forEach((e, k) => {
      const v = bridges[k]!;
      const a = xy(e.a);
      const b = xy(e.b);
      if (k === blockedEdge && blockedT > 0) {
        g.strokeStyle = 'rgba(248,113,113,0.7)';
        g.setLineDash([4, 4]);
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(a.x, a.y);
        g.lineTo(b.x, b.y);
        g.stroke();
        g.setLineDash([]);
      }
      if (!v) return;
      g.strokeStyle = done ? '#2dd4bf' : '#cbd5e1';
      g.lineWidth = 3;
      const off = v === 2 ? 4 : 0;
      for (const o of v === 2 ? [-off, off] : [0]) {
        g.beginPath();
        if (e.horizontal) {
          g.moveTo(a.x, a.y + o);
          g.lineTo(b.x, b.y + o);
        } else {
          g.moveTo(a.x + o, a.y);
          g.lineTo(b.x + o, b.y);
        }
        g.stroke();
      }
    });

    // Islands.
    const have = counts(p, bridges);
    p.islands.forEach((isl, i) => {
      const { x, y } = xy(i);
      const h = have[i]!;
      g.fillStyle = h === isl.need ? (done || linked ? '#0f766e' : '#134e4a') : h > isl.need ? '#7f1d1d' : palette.panel;
      g.beginPath();
      g.arc(x, y, R(), 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = i === sel ? palette.amber : h === isl.need ? '#2dd4bf' : h > isl.need ? palette.red : '#64748b';
      g.lineWidth = i === sel ? 3 : 2;
      g.stroke();
      if (i === sel && armed) {
        g.strokeStyle = palette.amber;
        g.setLineDash([3, 3]);
        g.beginPath();
        g.arc(x, y, R() + 5, 0, Math.PI * 2);
        g.stroke();
        g.setLineDash([]);
      }
      g.fillStyle = palette.text;
      g.font = `800 ${Math.round(cell * 0.42)}px system-ui, sans-serif`;
      g.fillText(String(isl.need), x, y + 1);
    });

    g.fillStyle = palette.muted;
    g.font = '13px system-ui, sans-serif';
    g.fillText(S.legend, W / 2, GY + n * cell + 22);
    drawButton(g, HINT_BTN, S.hint, { state: done ? 'disabled' : 'normal', font: '700 15px system-ui, sans-serif' });
    g.textBaseline = 'alphabetic';
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    const v = ctx.variant();
    level = v === 'easy' || v === 'hard' ? v : 'normal';
    p = generate(level, rng);
    cell = Math.floor(340 / p.n);
    gx = Math.round((W - p.n * cell) / 2);
    bridges = p.edges.map(() => 0);
    down = null;
    sel = -1;
    armed = false;
    hints = 0;
    time = 0;
    done = false;
    doneT = 0;
    score = 0;
    ctx.onScore(0);
    status();
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    (window as unknown as { __bridges?: () => { p: Puzzle; bridges: number[]; cell: number; gx: number } }).__bridges = () => ({ p, bridges, cell, gx });
  }

  return {
    start: () => loop.start(),
    pause() {
      down = null;
      loop.stop();
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (done) return;
      if (a.type === 'pointer') {
        if (a.phase === 'down') {
          keyboard = false;
          if (hit(HINT_BTN, a.x, a.y)) return hint();
          down = { x: a.x, y: a.y, island: islandAt(a.x, a.y) };
        } else if (a.phase === 'up' && down) {
          const d = down;
          down = null;
          const dx = a.x - d.x;
          const dy = a.y - d.y;
          if (d.island >= 0 && Math.hypot(dx, dy) > cell * 0.4) {
            // Dragged from an island: bridge in that direction.
            const dir: Direction = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
            cycle(edgeToward(d.island, dir));
            sel = -1;
          } else if (d.island >= 0) {
            // Tap an island, then a neighbour, to bridge them.
            if (sel >= 0 && sel !== d.island) {
              const k = p.edges.findIndex((e) => (e.a === sel && e.b === d.island) || (e.b === sel && e.a === d.island));
              if (k >= 0) {
                cycle(k);
                sel = -1;
                return;
              }
            }
            sel = sel === d.island ? -1 : d.island;
          } else {
            cycle(edgeNear(a.x, a.y));
            sel = -1;
          }
        }
        return;
      }
      if (a.type === 'direction' && a.pressed) {
        keyboard = true;
        if (sel < 0) sel = 0;
        else if (armed) cycle(edgeToward(sel, a.dir));
        else sel = islandToward(sel, a.dir);
      } else if (a.type === 'primary') {
        if (!keyboard) {
          keyboard = true;
          if (sel < 0) sel = 0;
          return;
        }
        if (sel < 0) sel = 0;
        else armed = !armed;
      } else if (a.type === 'digit' && a.value === 0) hint();
    },
    dispose: () => loop.stop(),
  };
}
