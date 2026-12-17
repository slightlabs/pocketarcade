/**
 * Beetle Code: write a little program that walks a beetle to every leaf.
 *
 * A program has a main list and one block of the player's own ("star"). Lists
 * are flat tokens: an opening token (repeat, until, if) always has a matching
 * 'end', so the editor only has to keep the pairs together.
 */
export type Cond = 'wall' | 'left' | 'right' | 'flower';
export type Token =
  | { k: 'F' | 'L' | 'R' | 'P' | 'until' | 'end' }
  | { k: 'rep'; n: number }
  | { k: 'if'; c: Cond };
export type Kind = Token['k'];
export interface Program {
  main: Token[];
  star: Token[];
}
export type List = keyof Program;

/** North, east, south, west. */
const DX = [0, 1, 0, -1];
const DY = [-1, 0, 1, 0];
export const SIZE = 7;
export interface At {
  x: number;
  y: number;
  dir: number;
}
export interface Level {
  start: At;
  /** Cells (y * SIZE + x) the beetle can walk on; the rest is hedge. */
  open: Set<number>;
  leaves: number[];
  flowers: Set<number>;
  /** Blocks offered, in palette order. */
  blocks: Kind[];
  conds: Cond[];
  /** Fewest blocks needed for three stars. */
  par: number;
  solution: Program;
}
export const cell = (x: number, y: number) => y * SIZE + x;

// ---- text form, used for the level list and tests: "3[F L] U[F] | F F"
const CONDS: Record<string, Cond> = { A: 'wall', l: 'left', r: 'right', f: 'flower' };
export function parse(text: string): Program {
  const [main = '', star = ''] = text.split('|');
  return { main: parseList(main), star: parseList(star) };
}
function parseList(text: string): Token[] {
  return (text.match(/\d\[|U\[|[Alrf]\[|\]|[FLRP]/g) ?? []).map((t): Token => {
    if (t === ']') return { k: 'end' };
    if (t === 'U[') return { k: 'until' };
    if (t.length === 2) return /\d/.test(t) ? { k: 'rep', n: Number(t[0]) } : { k: 'if', c: CONDS[t[0]!]! };
    return { k: t as 'F' | 'L' | 'R' | 'P' };
  });
}
export const isOpen = (t: Token) => t.k === 'rep' || t.k === 'until' || t.k === 'if';
/** Blocks used; closing brackets are free. */
export const size = (p: Program) => [...p.main, ...p.star].filter((t) => t.k !== 'end').length;

/** Index of the bracket paired with the one at `i`. */
export function partner(list: Token[], i: number): number {
  const step = list[i]!.k === 'end' ? -1 : 1;
  let depth = 0;
  for (let j = i; j >= 0 && j < list.length; j += step) {
    const t = list[j]!;
    if (isOpen(t)) depth++;
    else if (t.k === 'end') depth--;
    if (depth === 0) return j;
  }
  return -1;
}

// ---- running
export interface Step {
  list: List;
  i: number;
  at: At;
  what: 'move' | 'turn' | 'bump' | 'check';
  /** The leaf eaten on this step. */
  ate?: number;
}
export interface Run {
  steps: Step[];
  end: 'won' | 'bump' | 'short' | 'forever';
}
const MAX_STEPS = 500;
const MAX_DEPTH = 250;
class Stop {
  constructor(readonly end: Run['end']) {}
}

export function run(level: Pick<Level, 'start' | 'open' | 'leaves' | 'flowers'>, program: Program): Run {
  const steps: Step[] = [];
  const left = new Set(level.leaves);
  let at = { ...level.start };
  let work = 0;
  const free = (dir: number) => {
    const x = at.x + DX[dir]!;
    const y = at.y + DY[dir]!;
    return x >= 0 && y >= 0 && x < SIZE && y < SIZE && level.open.has(cell(x, y));
  };
  const test = (c: Cond) =>
    c === 'wall' ? !free(at.dir) : c === 'left' ? free((at.dir + 3) % 4) : c === 'right' ? free((at.dir + 1) % 4) : level.flowers.has(cell(at.x, at.y));
  const exec = (list: List, from: number, to: number, depth: number) => {
    if (depth > MAX_DEPTH) throw new Stop('forever');
    for (let i = from; i < to; i++) {
      const t = program[list][i]!;
      if (++work > MAX_STEPS) throw new Stop('forever');
      const note = (what: Step['what'], ate?: number) => steps.push({ list, i, at: { ...at }, what, ate });
      if (t.k === 'F') {
        if (!free(at.dir)) {
          note('bump');
          throw new Stop('bump');
        }
        at = { ...at, x: at.x + DX[at.dir]!, y: at.y + DY[at.dir]! };
        const c = cell(at.x, at.y);
        note('move', left.delete(c) ? c : undefined);
        if (!left.size) throw new Stop('won');
      } else if (t.k === 'L' || t.k === 'R') {
        at = { ...at, dir: (at.dir + (t.k === 'L' ? 3 : 1)) % 4 };
        note('turn');
      } else if (t.k === 'P') exec('star', 0, program.star.length, depth + 1);
      else if (isOpen(t)) {
        const close = partner(program[list], i);
        if (t.k === 'rep') for (let n = 0; n < t.n; n++) exec(list, i + 1, close, depth);
        else if (t.k === 'if') {
          note('check');
          if (test(t.c)) exec(list, i + 1, close, depth);
        } else
          for (;;) {
            // Counts as work even when empty, so it can't hang.
            if (++work > MAX_STEPS) throw new Stop('forever');
            exec(list, i + 1, close, depth);
          }
        i = close;
      }
    }
  };
  try {
    exec('main', 0, program.main.length, 0);
  } catch (e) {
    if (!(e instanceof Stop)) throw e;
    return { steps, end: e.end };
  }
  return { steps, end: 'short' };
}

// ---- editing
export interface Cursor {
  list: List;
  /** Insert before this index. */
  i: number;
}
export function insert(p: Program, cur: Cursor, t: Token): Cursor {
  p[cur.list].splice(cur.i, 0, t, ...(isOpen(t) ? [{ k: 'end' } as Token] : []));
  return { list: cur.list, i: cur.i + 1 };
}
/** Delete the block before the cursor. A loop or an if loses its brackets and keeps its contents. */
export function erase(p: Program, cur: Cursor): Cursor {
  const list = p[cur.list];
  const i = cur.i - 1;
  if (i < 0) return cur;
  const t = list[i]!;
  if (t.k !== 'end' && !isOpen(t)) {
    list.splice(i, 1);
    return { ...cur, i };
  }
  const j = partner(list, i);
  list.splice(Math.max(i, j), 1);
  list.splice(Math.min(i, j), 1);
  return { ...cur, i: i > j ? i - 1 : i };
}
/** Change a repeat's count or an if's question. */
export function cycle(t: Token, conds: Cond[]): void {
  if (t.k === 'rep') t.n = t.n >= 9 ? 2 : t.n + 1;
  else if (t.k === 'if') t.c = conds[(conds.indexOf(t.c) + 1) % conds.length]!;
}

// ---- levels
interface Spec {
  /** The program that solves it, which also sets par. */
  sol: string;
  /** Moves that trace the path; left out when the solution itself does. */
  path?: string;
  /** Moves after which there is a leaf (counting only F); the last is always one. */
  leaves?: number[];
  /** Same, for flowers. */
  flowers?: number[];
  /** Extra open cells, relative to the start as [right, up]. */
  extra?: [number, number][];
  /** No hedges at all. */
  field?: boolean;
  /** Starting direction (0 is up). */
  dir?: number;
  conds?: string;
  /** Leave these blocks out of the palette. */
  no?: string;
}
export const WORLDS = [8, 10, 11, 11];
const SPECS: Spec[] = [
  // Steps
  { sol: 'FFF', dir: 1 },
  { sol: 'FFFLFF', dir: 1 },
  { sol: 'FFRFF' },
  { sol: 'LFFRFF' },
  { sol: 'FFLFFLFF', leaves: [2, 4] },
  { sol: 'FLFRFLFRF', leaves: [2] },
  { sol: 'FFLLFFFF', leaves: [2] },
  { sol: 'FFRFFFRFF', leaves: [3], extra: [[-1, 2], [-1, 1], [-1, 3], [0, 3], [0, 4], [1, 4], [2, 4], [3, 4], [3, 3]] },
  // Repeat
  { sol: '5[F]', dir: 1 },
  { sol: '4[F]L3[F]', dir: 1 },
  { sol: '3[FLFR]', dir: 1 },
  { sol: '4[FFR]', leaves: [2, 4] },
  { sol: '6[F]L4[F]L6[F]', leaves: [6, 10], dir: 1 },
  { sol: '3[FFLFR]', leaves: [3, 6] },
  { sol: '4[4[F]R]', leaves: [4, 8, 12, 16] },
  { sol: '3[2[F]L2[F]R]', leaves: [4, 8] },
  { sol: '2[3[F]LFL3[F]RFR]', leaves: [3, 7, 11] },
  { sol: '4[2[F]RFLFR]', leaves: [4, 8, 12, 16] },
  // Sensors
  { sol: 'U[F]', path: 'FFFFFF', dir: 1 },
  { sol: 'U[FA[R]]', path: 'FFFFFFRFFFFFFRFFFFFFRFFFFRFFFFRFFRFF', conds: 'A' },
  { sol: 'U[FA[L]]', path: 'FFFFLFFFFLFFFFLFFLFF', conds: 'A', leaves: [4, 8] },
  { sol: 'U[Ff[R]]', path: 'FFFFRFFFFRFFRFF', flowers: [4, 8, 10], conds: 'f', field: true },
  { sol: 'U[Ff[L]A[R]]', path: 'FFLFFRFFLFFRFF', flowers: [2, 6], conds: 'fA', extra: [[0, 3], [-2, 5]] },
  { sol: 'U[Fl[L]r[R]]', path: 'FFLFFRFFRFFLFF', conds: 'lr', leaves: [4, 8] },
  { sol: 'U[Fr[R]]', path: 'FFFRFFFRFF', conds: 'rA', extra: [[0, 4], [0, 5], [4, 3], [5, 3], [3, 0]] },
  { sol: 'U[FA[RR]]', path: 'FFLLFFFFFF', conds: 'A', leaves: [2], dir: 1 },
  { sol: 'U[Fr[R]A[LL]]', path: 'FFFRFFFLLFFFRFFFLLFFFRFFF', conds: 'rA', leaves: [6, 12] },
  { sol: 'U[Fr[R]A[L]A[L]]', path: 'FFRFFLLFFRFFFFLFFLFFLLFFRFFRFF', conds: 'rAl', leaves: [4, 12, 14] },
  { sol: 'U[2[F]f[R]A[L]]', path: 'FFRFFLFFRFFLFF', flowers: [2, 6], conds: 'fAlr', extra: [[0, 3], [2, 5]], leaves: [4, 8] },
  // Your own block
  { sol: 'PPP|FFLFR', leaves: [3, 6], no: 'rep' },
  { sol: 'PRPRP|FFF', leaves: [3, 6], no: 'rep' },
  { sol: 'PPRPP|FLFR', leaves: [4], no: 'rep' },
  { sol: '4[PR]|FFLFR', leaves: [3, 6, 9, 12] },
  { sol: 'PP|3[F]L2[F]R', leaves: [5] },
  { sol: 'PRRP|3[FLFR]', leaves: [6, 12], },
  { sol: '4[PR]|3[F]LL3[F]', leaves: [3, 9, 15, 21] },
  { sol: 'P|FP', path: 'FFFFFF', dir: 1, no: 'rep' },
  { sol: 'P|FA[R]P', path: 'FFFFFFRFFFFFFRFFFFFFRFFFFRFFFFRFFRFF', conds: 'A', no: 'rep', leaves: [12] },
  { sol: '3[PRPL]|2[F]', leaves: [4, 8] },
  { sol: 'U[PA[L]]|2[F]f[R]', path: 'FFRFFRFFLFFLFFLFF', flowers: [2, 4], conds: 'fAlr', extra: [[0, 3], [3, 2]], leaves: [6, 10] },
];
export const LEVELS = SPECS.length;
export const worldOf = (lv: number) => {
  let w = 0;
  for (let n = lv; n >= WORLDS[w]!; w++) n -= WORLDS[w]!;
  return w;
};
export const firstOf = (world: number) => WORLDS.slice(0, world).reduce((a, b) => a + b, 0);

/** Where each F of a path leads, on unlimited open ground from (0, 0). */
function trace(path: string, dir: number): [number, number][] {
  const p = parse(path);
  const out: [number, number][] = [[0, 0]];
  let [x, y] = [0, 0];
  const go = (from: number, to: number, list: Token[]) => {
    for (let i = from; i < to; i++) {
      const t = list[i]!;
      if (t.k === 'F') out.push([(x += DX[dir]!), (y += DY[dir]!)]);
      else if (t.k === 'L') dir = (dir + 3) % 4;
      else if (t.k === 'R') dir = (dir + 1) % 4;
      else if (t.k === 'P') go(0, p.star.length, p.star);
      else if (t.k === 'rep') {
        const close = partner(list, i);
        for (let n = 0; n < t.n; n++) go(i + 1, close, list);
        i = close;
      }
    }
  };
  go(0, p.main.length, p.main);
  return out;
}

const ALL_BLOCKS: Kind[][] = [
  ['F', 'L', 'R'],
  ['F', 'L', 'R', 'rep'],
  ['F', 'L', 'R', 'rep', 'until', 'if'],
  ['F', 'L', 'R', 'rep', 'P'],
];

export function makeLevel(lv: number): Level {
  const s = SPECS[lv]!;
  const dir = s.dir ?? 0;
  const way = trace(s.path ?? s.sol, dir);
  const extra = (s.extra ?? []).map(([r, u]) => [r, -u] as [number, number]);
  const all = [...way, ...extra];
  const xs = all.map(([x]) => x);
  const ys = all.map(([, y]) => y);
  // Centre the garden on the board.
  const ox = Math.floor((SIZE - (Math.max(...xs) - Math.min(...xs) + 1)) / 2) - Math.min(...xs);
  const oy = Math.floor((SIZE - (Math.max(...ys) - Math.min(...ys) + 1)) / 2) - Math.min(...ys);
  const c = ([x, y]: [number, number]) => cell(x + ox, y + oy);
  const world = worldOf(lv);
  const solution = parse(s.sol);
  const used = new Set([...solution.main, ...solution.star].map((t) => t.k));
  const blocks = [...ALL_BLOCKS[world]!, ...(world === 3 ? (['until', 'if'] as Kind[]).filter((k) => used.has(k)) : [])];
  return {
    start: { x: ox, y: oy, dir },
    open: new Set(s.field ? Array.from({ length: SIZE * SIZE }, (_, i) => i) : all.map(c)),
    leaves: [...new Set([...(s.leaves ?? []), way.length - 1].map((i) => c(way[i]!)))],
    flowers: new Set((s.flowers ?? []).map((i) => c(way[i]!))),
    blocks: blocks.filter((k) => k !== s.no && !(k === 'if' && !s.conds)),
    conds: [...(s.conds ?? '')].map((x) => CONDS[x]!),
    par: size(solution),
    solution,
  };
}

// ---- progress
export interface Progress {
  stars: number[];
  current: number;
}
export const newProgress = (): Progress => ({ stars: Array.from({ length: LEVELS }, () => 0), current: 0 });
export const totalStars = (p: Progress) => p.stars.reduce((a, b) => a + b, 0);
export const starsFor = (blocks: number, par: number) => (blocks <= par ? 3 : blocks <= par + 3 ? 2 : 1);
/** In order, but the first level of every world is open so older players can jump in. */
export const unlocked = (p: Progress, lv: number) => lv === firstOf(worldOf(lv)) || p.stars[lv]! > 0 || p.stars[lv - 1]! > 0;

// ---- levels players build
export const CUSTOM_BLOCKS: Kind[] = ['F', 'L', 'R', 'rep', 'until', 'if', 'P'];
export const CUSTOM_CONDS: Cond[] = ['wall', 'left', 'right', 'flower'];
export type Tile = 'hedge' | 'grass' | 'leaf' | 'flower';
const TILES: Tile[] = ['hedge', 'grass', 'leaf', 'flower'];
export interface Design {
  tiles: Tile[];
  start: At;
}
export const newDesign = (): Design => ({
  tiles: Array.from({ length: SIZE * SIZE }, (_, i) => (Math.floor(i / SIZE) === 3 && i % SIZE > 0 && i % SIZE < 6 ? (i % SIZE === 5 ? 'leaf' : 'grass') : 'hedge')),
  start: { x: 1, y: 3, dir: 1 },
});
export function designLevel(d: Design): Level {
  const at = (t: Tile) => d.tiles.flatMap((x, i) => (x === t ? [i] : []));
  return {
    start: { ...d.start },
    open: new Set(d.tiles.flatMap((t, i) => (t === 'hedge' ? [] : [i]))),
    leaves: at('leaf'),
    flowers: new Set(at('flower')),
    blocks: CUSTOM_BLOCKS,
    conds: CUSTOM_CONDS,
    par: 99,
    solution: { main: [], star: [] },
  };
}
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
/** A short code for a link: version, start, the builder's block count, then three tiles per character. */
export function encode(d: Design, par: number): string {
  let out = `1${ABC[cell(d.start.x, d.start.y)]}${ABC[d.start.dir]}${ABC[Math.min(63, par)]}`;
  for (let i = 0; i < d.tiles.length; i += 3) {
    let v = 0;
    for (let k = 0; k < 3; k++) v = v * 4 + Math.max(0, TILES.indexOf(d.tiles[i + k] ?? 'hedge'));
    out += ABC[v];
  }
  return out;
}
/** Read a code from a link; null for anything that isn't a playable level. */
export function decode(code: string): { design: Design; par: number } | null {
  const tileChars = Math.ceil((SIZE * SIZE) / 3);
  if (code[0] !== '1' || code.length !== 4 + tileChars) return null;
  const n = [...code.slice(1)].map((ch) => ABC.indexOf(ch));
  if (n.some((v) => v < 0)) return null;
  const [pos, dir, par, ...rest] = n as [number, number, number, ...number[]];
  const tiles = rest.flatMap((v) => [TILES[v >> 4]!, TILES[(v >> 2) & 3]!, TILES[v & 3]!]).slice(0, SIZE * SIZE);
  if (pos >= SIZE * SIZE || dir > 3 || par < 1 || tiles[pos] === 'hedge' || tiles[pos] === 'leaf' || !tiles.includes('leaf')) return null;
  return { design: { tiles, start: { x: pos % SIZE, y: Math.floor(pos / SIZE), dir } }, par };
}
