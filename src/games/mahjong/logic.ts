/**
 * Mahjong solitaire rules.
 *
 * - Tiles are stacked in layers. Match two identical tiles that are both
 *   free: nothing on top, and nothing touching on the left or on the right.
 * - Every deal is built backwards from a solution, so it can always be
 *   cleared. If you get stuck, Shuffle rearranges the remaining tiles into a
 *   solvable layout (3 per game).
 * - Points: 10 per pair × combo (quick matches build it up to ×5), a time
 *   bonus for clearing; hints cost 20, shuffles 50.
 *
 * Positions use half-tile units, so layers can sit half a tile over.
 */
import type { Difficulty } from '../shared/difficulty';

export const KINDS = 34; // 9 dots, 9 bamboo, 9 characters, 4 winds, 3 dragons
export const MAX_SHUFFLES = 3;
const COMBO_TIME = 4;

export interface Tile {
  id: number;
  x: number; // half-tile units
  y: number;
  z: number;
  kind: number;
  gone: boolean;
}

/** Layers as [cols, rows, cutCorners] rectangles, centred on the base layer. */
export const LAYOUTS: Record<Difficulty, [number, number, boolean][]> = {
  easy: [
    [8, 6, true],
    [6, 4, false],
    [2, 2, false],
  ],
  normal: [
    [8, 8, true],
    [6, 6, false],
    [4, 2, false],
    [2, 2, false],
  ],
  hard: [
    [9, 10, true],
    [7, 6, false],
    [3, 2, false],
    [2, 1, false],
  ],
};

export function positions(difficulty: Difficulty): { x: number; y: number; z: number }[] {
  const layers = LAYOUTS[difficulty];
  const [w0, h0] = layers[0]!;
  const out: { x: number; y: number; z: number }[] = [];
  layers.forEach(([w, h, cut], z) => {
    for (let r = 0; r < h; r++)
      for (let c = 0; c < w; c++) {
        if (cut && (r === 0 || r === h - 1) && (c === 0 || c === w - 1)) continue;
        out.push({ x: w0 - w + c * 2, y: h0 - h + r * 2, z });
      }
  });
  return out;
}

export function isFree(tiles: Tile[], t: Tile): boolean {
  if (t.gone) return false;
  let left = false;
  let right = false;
  for (const o of tiles) {
    if (o.gone || o === t) continue;
    const overlapY = Math.abs(o.y - t.y) < 2;
    if (o.z === t.z + 1 && overlapY && Math.abs(o.x - t.x) < 2) return false;
    if (o.z === t.z && overlapY) {
      if (o.x === t.x - 2) left = true;
      if (o.x === t.x + 2) right = true;
    }
  }
  return !(left && right);
}

/**
 * Give kinds to the tiles so the stack can be cleared: repeatedly take two
 * tiles that would be free, as if playing backwards, and pair them.
 * `kinds` lists one entry per pair. Returns false if it got stuck.
 */
function assign(tiles: Tile[], kinds: number[], rng: () => number, solution: [number, number][] = []): boolean {
  const live = tiles.filter((t) => !t.gone);
  const pool = kinds.slice();
  for (let k = pool.length - 1; k > 0; k--) {
    const j = Math.floor(rng() * (k + 1));
    [pool[k], pool[j]] = [pool[j]!, pool[k]!];
  }
  const removed: Tile[] = [];
  for (const kind of pool) {
    const free = live.filter((t) => !t.gone && isFree(live, t));
    if (free.length < 2) {
      for (const t of removed) t.gone = false;
      return false;
    }
    // Prefer taking from high up, which keeps more options open lower down.
    free.sort((a, b) => b.z - a.z + (rng() - 0.5) * 1.5);
    const a = free[0]!;
    const rest = free.slice(1);
    const b = rest[Math.floor(rng() * Math.min(rest.length, 4))]!;
    a.kind = kind;
    b.kind = kind;
    a.gone = true;
    b.gone = true;
    removed.push(a, b);
  }
  for (const t of removed) t.gone = false;
  // The order the pairs were taken is a way to clear the stack.
  solution.length = 0;
  for (let k = 0; k < removed.length; k += 2) solution.push([removed[k]!.id, removed[k + 1]!.id]);
  return true;
}

export interface MahjongState {
  tiles: Tile[];
  selected: number; // tile id or -1
  score: number;
  combo: number;
  sinceMatch: number;
  time: number;
  shuffles: number;
  hints: number;
  won: boolean;
  stuck: boolean;
  difficulty: Difficulty;
  history: { a: number; b: number; points: number }[];
  /** One way to clear the remaining tiles (from the deal or the last shuffle). */
  solution: [number, number][];
  rng: () => number;
}

export function createMahjongState(rng: () => number, difficulty: Difficulty = 'normal'): MahjongState {
  const spots = positions(difficulty);
  const pairs = spots.length / 2;
  // Each kind appears four times (two pairs); fewer kinds on smaller layouts.
  const kinds: number[] = [];
  const order = Array.from({ length: KINDS }, (_, i) => i);
  for (let k = order.length - 1; k > 0; k--) {
    const j = Math.floor(rng() * (k + 1));
    [order[k], order[j]] = [order[j]!, order[k]!];
  }
  for (let p = 0; p < pairs; p++) kinds.push(order[Math.floor(p / 2) % KINDS]!);
  const tiles: Tile[] = spots.map((p, id) => ({ ...p, id, kind: -1, gone: false }));
  const solution: [number, number][] = [];
  for (let tries = 0; tries < 200 && !assign(tiles, kinds, rng, solution); tries++);
  return {
    tiles,
    selected: -1,
    score: 0,
    combo: 0,
    sinceMatch: 99,
    time: 0,
    shuffles: 0,
    hints: 0,
    won: false,
    stuck: false,
    difficulty,
    history: [],
    solution,
    rng,
  };
}

export const freeTiles = (s: MahjongState) => s.tiles.filter((t) => isFree(s.tiles, t));

/** A matching pair of free tiles, or null. */
export function findPair(s: MahjongState): [Tile, Tile] | null {
  const seen = new Map<number, Tile>();
  for (const t of freeTiles(s)) {
    const other = seen.get(t.kind);
    if (other) return [other, t];
    seen.set(t.kind, t);
  }
  return null;
}

export function timeBonus(s: MahjongState): number {
  const mult = { easy: 1, normal: 1.5, hard: 2 }[s.difficulty];
  return Math.round(Math.max(100, 1500 - s.time) * mult);
}

export type TapResult = 'select' | 'deselect' | 'blocked' | 'match' | 'won' | 'none';

export function tap(s: MahjongState, id: number): TapResult {
  const t = s.tiles[id];
  if (!t || t.gone || s.won) return 'none';
  if (!isFree(s.tiles, t)) return 'blocked';
  if (s.selected === id) {
    s.selected = -1;
    return 'deselect';
  }
  const sel = s.tiles[s.selected];
  if (!sel || sel.kind !== t.kind) {
    s.selected = id;
    return 'select';
  }
  sel.gone = true;
  t.gone = true;
  s.selected = -1;
  s.combo = s.sinceMatch < COMBO_TIME ? Math.min(5, s.combo + 1) : 1;
  s.sinceMatch = 0;
  const points = 10 * s.combo;
  s.score += points;
  s.history.push({ a: sel.id, b: t.id, points });
  if (s.tiles.every((x) => x.gone)) {
    s.won = true;
    s.score += timeBonus(s);
    return 'won';
  }
  s.stuck = !findPair(s);
  return 'match';
}

export function step(s: MahjongState, dt: number): void {
  if (s.won) return;
  s.time += dt;
  s.sinceMatch += dt;
}

export function undo(s: MahjongState): boolean {
  const h = s.history.pop();
  if (!h || s.won) return false;
  s.tiles[h.a]!.gone = false;
  s.tiles[h.b]!.gone = false;
  s.score = Math.max(0, s.score - h.points);
  s.selected = -1;
  s.combo = 0;
  s.stuck = !findPair(s);
  return true;
}

export function takeHint(s: MahjongState): [Tile, Tile] | null {
  const p = findPair(s);
  if (p) {
    s.hints++;
    s.score = Math.max(0, s.score - 20);
  }
  return p;
}

/** Rearrange the remaining tiles into a layout that can still be cleared. */
export function shuffle(s: MahjongState): boolean {
  if (s.won || s.shuffles >= MAX_SHUFFLES) return false;
  const live = s.tiles.filter((t) => !t.gone);
  const counts = new Map<number, number>();
  for (const t of live) counts.set(t.kind, (counts.get(t.kind) ?? 0) + 1);
  const kinds: number[] = [];
  for (const [k, n] of counts) for (let i = 0; i < n / 2; i++) kinds.push(k);
  let ok = false;
  for (let tries = 0; tries < 200 && !ok; tries++) ok = assign(s.tiles, kinds, s.rng, s.solution);
  if (!ok) return false;
  s.shuffles++;
  s.score = Math.max(0, s.score - 50);
  s.selected = -1;
  s.history = [];
  s.stuck = !findPair(s);
  return true;
}
