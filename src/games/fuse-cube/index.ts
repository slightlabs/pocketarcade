import type { Direction, Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { clear, palette, prepareContext } from '../shared/canvas';
import { createRng } from '../shared/math';
import { beep, haptic } from '../shared/sound';
import { styleFor } from '../shared/tiles';
import {
  cellCoords,
  createCubeState,
  CUBE_DIRS,
  playTurn,
  screenVectors,
  sizeFromVariant,
  swipeToDir,
  type CubeDir,
  type CubeState,
  type TurnResult,
} from './logic';
import { pickStrings } from '../shared/i18n';
import { STRINGS } from './strings';

const W = 480;
const H = 720;
const SLIDE_S = 0.12;
const POP_S = 0.12;
/** Drag distance (logical px) that counts as a swipe. */
const SWIPE = 26;

// The cube is drawn as an exploded stack of layers, top layer highest.
const BOARD_TOP = 34;
const BOARD_BOTTOM = 552;
const LAYER_GAP = 22;
const PAD_X = W / 2;
const PAD_Y = H - 84;
const PAD_R = 56;
const BTN_R = 25;

interface Geometry {
  n: number;
  /** Screen step for one cell along +x is (a, b); along +y it is (-a, b). */
  a: number;
  b: number;
  /** Slab thickness under each layer. */
  th: number;
  /** Vertical distance between layers. */
  step: number;
  /** Height of a tile block. */
  lift: number;
}

function geometry(n: number): Geometry {
  const ratio = n === 3 ? 0.42 : 0.34;
  const th = 8;
  const avail = BOARD_BOTTOM - BOARD_TOP - (n - 1) * LAYER_GAP - n * th;
  const a = Math.min((W - 48) / (2 * n), avail / (2 * n * n * ratio));
  const b = a * ratio;
  return { n, a, b, th, step: 2 * n * b + LAYER_GAP + th, lift: b * 0.7 };
}

const KEY_DIRS: Record<Direction, CubeDir> = { right: 'x+', left: 'y+', up: 'z+', down: 'z-' };
/** Number keys laid out like a numeric keypad: 7 8 9 above, 1 2 3 below. */
const DIGIT_DIRS: Record<number, CubeDir> = { 7: 'x-', 8: 'z+', 9: 'y-', 1: 'y+', 2: 'z-', 3: 'x+' };

export default function createFuseCube(ctx: GameContext): Game {
  const S = pickStrings(STRINGS, ctx.locale());
  const rng = createRng();
  let geo = geometry(sizeFromVariant(ctx.variant()));
  let vectors = screenVectors(geo.a, geo.b);
  let s: CubeState = createCubeState(geo.n, rng);
  let anim: { t: number; turn: TurnResult } | null = null;
  let pendingOver = false;
  let flash: { dir: CubeDir; t: number } | null = null;
  let drag: { x: number; y: number; swiped: boolean } | null = null;

  /** Project continuous cell coordinates (cell centres sit at i + 0.5) onto the canvas. */
  const project = (x: number, y: number, z: number) => ({
    x: W / 2 + (x - y) * geo.a,
    y: BOARD_TOP + (geo.n - 1 - z) * geo.step + (x + y) * geo.b,
  });

  /** Buttons sit evenly round a hexagon; their arrows follow the cube's real axes. */
  const padButton = (d: CubeDir) => {
    const v = vectors[d];
    const angle = v.x === 0 ? Math.atan2(v.y, 0) : Math.atan2(Math.sign(v.y) * 0.5, Math.sign(v.x) * Math.sqrt(3) / 2);
    return { x: PAD_X + Math.cos(angle) * PAD_R, y: PAD_Y + Math.sin(angle) * PAD_R };
  };

  const status = () => ctx.onStatus?.(S.status(s.highest));

  const finishAnimation = () => {
    anim = null;
    if (pendingOver) {
      pendingOver = false;
      beep(ctx.settings.sound, 120, 260, 'sawtooth');
      loop.stop();
      render();
      ctx.onGameOver(s.score);
    }
  };

  const update = (dt: number) => {
    if (flash) {
      flash.t -= dt;
      if (flash.t <= 0) flash = null;
    }
    if (!anim) return;
    anim.t += dt;
    if (anim.t >= SLIDE_S + POP_S) finishAnimation();
  };

  const poly = (g: CanvasRenderingContext2D, pts: { x: number; y: number }[], fill: string) => {
    g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)));
    g.closePath();
    g.fillStyle = fill;
    g.fill();
  };

  const shade = (g: CanvasRenderingContext2D, pts: { x: number; y: number }[], fill: string, dark: number) => {
    poly(g, pts, fill);
    poly(g, pts, `rgba(0,0,0,${dark})`);
  };

  const drawLayer = (g: CanvasRenderingContext2D, z: number) => {
    const { n, th } = geo;
    const c = [project(0, 0, z), project(n, 0, z), project(n, n, z), project(0, n, z)];
    const down = (p: { x: number; y: number }) => ({ x: p.x, y: p.y + th });
    shade(g, [c[1]!, c[2]!, down(c[2]!), down(c[1]!)], palette.panel, 0.45);
    shade(g, [c[2]!, c[3]!, down(c[3]!), down(c[2]!)], palette.panel, 0.3);
    poly(g, c, palette.panel);
    for (let x = 0; x < n; x++) {
      for (let y = 0; y < n; y++) {
        const f = 0.44;
        const cx = x + 0.5;
        const cy = y + 0.5;
        poly(g, [project(cx - f, cy - f, z), project(cx + f, cy - f, z), project(cx + f, cy + f, z), project(cx - f, cy + f, z)], palette.grid);
      }
    }
    // Layer number at the left corner, so "which layer" isn't only a matter of height.
    const left = project(0, n, z);
    g.fillStyle = palette.muted;
    g.font = '600 13px ui-monospace, Menlo, Consolas, monospace';
    g.textAlign = 'right';
    g.textBaseline = 'middle';
    g.fillText(S.layer(z + 1), left.x - 8, left.y + th / 2);
  };

  const drawTile = (g: CanvasRenderingContext2D, x: number, y: number, z: number, level: number, scale = 1) => {
    const st = styleFor(level);
    const f = 0.4 * scale;
    const lift = geo.lift * scale;
    const up = (p: { x: number; y: number }) => ({ x: p.x, y: p.y - lift });
    const back = project(x - f, y - f, z);
    const right = project(x + f, y - f, z);
    const front = project(x + f, y + f, z);
    const left = project(x - f, y + f, z);
    shade(g, [up(right), up(front), front, right], st.fill, 0.38);
    shade(g, [up(front), up(left), left, front], st.fill, 0.22);
    const top = [up(back), up(right), up(front), up(left)];
    poly(g, top, st.fill);
    if (level >= 12) {
      g.strokeStyle = palette.text;
      g.lineWidth = 2;
      g.stroke();
    }
    // A bright edge along the back gives the block a lit top.
    g.strokeStyle = 'rgba(255,255,255,0.25)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(top[3]!.x, top[3]!.y);
    g.lineTo(top[0]!.x, top[0]!.y);
    g.lineTo(top[1]!.x, top[1]!.y);
    g.stroke();
    const c = project(x, y, z);
    const size = Math.round(Math.min(geo.b * 1.25, geo.a * 0.62) * (level >= 10 ? 0.85 : 1) * scale);
    g.fillStyle = st.text;
    g.font = `700 ${size}px ui-monospace, Menlo, Consolas, monospace`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(String(level), c.x, c.y - lift + 1);
  };

  const drawPad = (g: CanvasRenderingContext2D) => {
    g.fillStyle = palette.grid;
    g.beginPath();
    g.arc(PAD_X, PAD_Y, 9, 0, Math.PI * 2);
    g.fill();
    for (const d of CUBE_DIRS) {
      const p = padButton(d);
      const v = vectors[d];
      g.fillStyle = flash?.dir === d ? palette.teal : palette.panel;
      g.beginPath();
      g.arc(p.x, p.y, BTN_R, 0, Math.PI * 2);
      g.fill();
      // Arrow pointing the way tiles will slide.
      const px = -v.y;
      const py = v.x;
      const ink = flash?.dir === d ? palette.bg : palette.text;
      g.strokeStyle = ink;
      g.lineWidth = 4;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(p.x - v.x * 11, p.y - v.y * 11);
      g.lineTo(p.x + v.x * 3, p.y + v.y * 3);
      g.stroke();
      g.fillStyle = ink;
      g.beginPath();
      g.moveTo(p.x + v.x * 13, p.y + v.y * 13);
      g.lineTo(p.x + v.x * 1 + px * 8, p.y + v.y * 1 + py * 8);
      g.lineTo(p.x + v.x * 1 - px * 8, p.y + v.y * 1 - py * 8);
      g.closePath()
      g.fill();
    }
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    clear(g, W, H);
    const { n } = geo;

    // Dashed uprights tie the layers into one cube.
    g.strokeStyle = 'rgba(138,155,189,0.35)';
    g.lineWidth = 1.5;
    g.setLineDash([4, 5]);
    for (const [x, y] of [[0, 0], [n, 0], [n, n], [0, n]] as const) {
      const a = project(x, y, 0);
      const b = project(x, y, n - 1);
      g.beginPath();
      g.moveTo(a.x, a.y);
      g.lineTo(b.x, b.y);
      g.stroke();
    }
    g.setLineDash([]);
    for (let z = 0; z < n; z++) drawLayer(g, z);

    type Piece = { x: number; y: number; z: number; level: number; scale: number };
    const pieces: Piece[] = [];
    if (anim && anim.t < SLIDE_S) {
      const p = anim.t / SLIDE_S;
      const e = 1 - (1 - p) * (1 - p);
      for (const m of anim.turn.moves) {
        const a = cellCoords(n, m.from);
        const b = cellCoords(n, m.to);
        pieces.push({
          x: a.x + (b.x - a.x) * e + 0.5,
          y: a.y + (b.y - a.y) * e + 0.5,
          z: a.z + (b.z - a.z) * e,
          level: m.level,
          scale: 1,
        });
      }
    } else {
      const popT = anim ? (anim.t - SLIDE_S) / POP_S : 1;
      s.cube.forEach((level, i) => {
        if (!level) return;
        const c = cellCoords(n, i);
        let scale = 1;
        if (anim && anim.turn.fused.includes(i)) scale = 1 + 0.12 * Math.sin(Math.PI * popT);
        if (anim && anim.turn.spawned === i) scale = Math.max(0.2, popT);
        pieces.push({ x: c.x + 0.5, y: c.y + 0.5, z: c.z, level, scale });
      });
    }
    // Painter's order: lower layers first, then back to front within a layer.
    pieces.sort((p, q) => p.z - q.z || p.x + p.y - (q.x + q.y));
    for (const p of pieces) drawTile(g, p.x, p.y, p.z, p.level, p.scale);

    drawPad(g);
  };

  const loop = createLoop(update, render);

  const play = (dir: CubeDir) => {
    if (pendingOver) return;
    flash = { dir, t: 0.15 };
    if (anim) finishAnimation(); // a fast player skips the rest of the animation
    const turn = playTurn(s, dir, rng);
    if (!turn) {
      render();
      return;
    }
    if (turn.fused.length) {
      beep(ctx.settings.sound, 420 + s.highest * 40, 60, 'triangle');
      haptic(ctx.settings.vibration, 8);
    } else beep(ctx.settings.sound, 260, 25);
    ctx.onScore(s.score);
    status();
    pendingOver = s.over;
    if (ctx.settings.reducedMotion) finishAnimation();
    else anim = { t: 0, turn };
    render();
  };

  const padHit = (x: number, y: number): CubeDir | null => {
    for (const d of CUBE_DIRS) {
      const p = padButton(d);
      if (Math.hypot(x - p.x, y - p.y) <= BTN_R + 6) return d;
    }
    return null;
  };

  const reset = () => {
    loop.stop();
    geo = geometry(sizeFromVariant(ctx.variant()));
    vectors = screenVectors(geo.a, geo.b);
    s = createCubeState(geo.n, rng);
    anim = null;
    flash = null;
    drag = null;
    pendingOver = false;
    ctx.onScore(0);
    status();
    render();
  };
  reset();

  // For tests and media capture.
  if (import.meta.env.DEV) (window as unknown as { __fuseCube?: () => CubeState }).__fuseCube = () => s;

  return {
    start: () => loop.start(),
    pause: () => {
      drag = null;
      loop.stop();
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (a.type === 'direction') {
        if (a.pressed) play(KEY_DIRS[a.dir]);
      } else if (a.type === 'key') {
        play(a.key === 'q' ? 'x-' : 'y-');
      } else if (a.type === 'digit') {
        const d = DIGIT_DIRS[a.value];
        if (d) play(d);
      } else if (a.type === 'pointer') {
        if (a.phase === 'down') drag = { x: a.x, y: a.y, swiped: false };
        else if (drag && a.phase === 'move' && !drag.swiped) {
          const dx = a.x - drag.x;
          const dy = a.y - drag.y;
          // One drag is one move; swipes starting on the pad still count.
          if (Math.hypot(dx, dy) >= SWIPE) {
            drag.swiped = true;
            play(swipeToDir(dx, dy, vectors));
          }
        } else if (drag && a.phase === 'up') {
          if (!drag.swiped) {
            const d = padHit(drag.x, drag.y);
            if (d && d === padHit(a.x, a.y)) play(d);
          }
          drag = null;
        }
      }
    },
    dispose: () => loop.stop(),
  };
}
