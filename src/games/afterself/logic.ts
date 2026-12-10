/**
 * Afterself: a time-loop puzzle. Each loop you get a fixed number of turns; when it runs out (or you rewind), time
 * resets and every earlier self replays its moves beside you. Plates hold doors open while anyone stands on them.
 * Bodies never block each other. A door cannot close on someone standing in it.
 */
export type Move = 'U' | 'D' | 'L' | 'R' | 'W';
export const DIRS: Record<Move, [number, number]> = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0], W: [0, 0] };

export interface Level {
  /** '#' wall, '.' floor, 'S' start, 'E' exit, a–c plates, A–C doors, 'o' crate (on floor). */
  map: string[];
  turns: number;
  loops: number;
}

/** Hand-made rooms. Every one is checked solvable by the tests. */
export const LEVELS: Level[] = [
  { map: ['#########', '#S.....E#', '#########'], turns: 8, loops: 1 },
  { map: ['#########', '#S.a#..E#', '#...A...#', '#########'], turns: 10, loops: 2 },
  { map: ['#########', '#S.o.a..#', '#.......#', '#######A#', '#######E#', '#########'], turns: 10, loops: 1 },
  { map: ['#########', '#a......#', '#.#####.#', '#.#E#S#.#', '#.#A#.#.#', '#.......#', '#########'], turns: 12, loops: 2 },
  { map: ['###########', '#a...S...b#', '#####.#####', '#####A#####', '#####B#####', '#####E#####', '###########'], turns: 8, loops: 3 },
  { map: ['###########', '#S..#.....#', '#.a.A..b..#', '#...#.....#', '#####B#####', '#####E#####', '###########'], turns: 10, loops: 3 },
  { map: ['###########', '#S.a#.....#', '#...A.o.b.#', '#...#.....#', '#####B#####', '#####E#####', '###########'], turns: 13, loops: 2 },
  { map: ['#########', '#S.#...E#', '#..A.o..#', '#..#.#B##', '#a.#.b..#', '#########'], turns: 10, loops: 2 },
  { map: ['###########', '#S..#.o.b.#', '#...A.....#', '#.a.#.....#', '#####B#####', '#####.#####', '#c..o.C..E#', '###########'], turns: 26, loops: 2 },
  { map: ['###########', '#S...A...b#', '#.###.###.#', '#a#o.....B#', '#.#.#####.#', '#...C...cE#', '###########'], turns: 14, loops: 3 },
  { map: ['###########', '#a.......c#', '#.###.###.#', '#.#.oSo.#.#', '#.#.....#.#', '#.###A###.#', '#b..#B#...#', '####CE#####', '###########'], turns: 14, loops: 2 },
  { map: ['###########', '#E.A.B.C.S#', '#########.#', '#a...b...c#', '###########'], turns: 13, loops: 2 },
]
export interface Body {
  x: number;
  y: number;
}
export interface State {
  level: number;
  past: Move[][]; // finished loops
  cur: Move[]; // this loop so far
  over: 'won' | 'lost' | null;
}
export interface Frame {
  bodies: Body[]; // past selves then you (last)
  crates: Body[];
  open: boolean[]; // per door letter a,b,c
}

export const at = (lv: Level, x: number, y: number) => lv.map[y]?.[x] ?? '#';
export function startOf(lv: Level): Body {
  for (let y = 0; y < lv.map.length; y++) {
    const x = lv.map[y]!.indexOf('S');
    if (x >= 0) return { x, y };
  }
  return { x: 1, y: 1 };
}
const PLATES = 'abc';
const DOORS = 'ABC';

function openDoors(lv: Level, things: Body[]): boolean[] {
  return [0, 1, 2].map((k) => things.some((b) => at(lv, b.x, b.y) === PLATES[k] || at(lv, b.x, b.y) === DOORS[k]));
}
export function cratesOf(lv: Level): Body[] {
  const out: Body[] = [];
  lv.map.forEach((row, y) => [...row].forEach((ch, x) => ch === 'o' && out.push({ x, y })));
  return out;
}

/** Replay every loop up to turn t (the current loop's moves included). Returns frames 0..t. */
export function simulate(lv: Level, loops: Move[][], t: number): Frame[] {
  const s = startOf(lv);
  const bodies = loops.map(() => ({ ...s }));
  const crates = cratesOf(lv);
  const frames: Frame[] = [];
  let open = openDoors(lv, [...bodies, ...crates]);
  const snap = () => frames.push({ bodies: bodies.map((b) => ({ ...b })), crates: crates.map((b) => ({ ...b })), open });
  snap();
  const free = (x: number, y: number) => {
    const c = at(lv, x, y);
    const d = DOORS.indexOf(c);
    return c !== '#' && (d < 0 || open[d]!);
  };
  for (let k = 0; k < t; k++) {
    // Oldest self first; each move sees the crates as the previous selves left them.
    bodies.forEach((b, i) => {
      const [dx, dy] = DIRS[loops[i]![k] ?? 'W'];
      if (!dx && !dy) return;
      const nx = b.x + dx;
      const ny = b.y + dy;
      if (!free(nx, ny)) return;
      const cr = crates.find((q) => q.x === nx && q.y === ny);
      if (cr) {
        const cx = nx + dx;
        const cy = ny + dy;
        if (!free(cx, cy) || crates.some((q) => q.x === cx && q.y === cy) || bodies.some((q) => q.x === cx && q.y === cy)) return;
        cr.x = cx;
        cr.y = cy;
      }
      b.x = nx;
      b.y = ny;
    });
    open = openDoors(lv, [...bodies, ...crates]);
    snap();
  }
  return frames;
}

export const newState = (level: number): State => ({ level, past: [], cur: [], over: null });
export const loopsOf = (s: State) => [...s.past, s.cur];

/** Where everyone is right now. */
export const now = (s: State) => {
  const f = simulate(LEVELS[s.level]!, loopsOf(s), s.cur.length);
  return f[f.length - 1]!;
};

export type Ev = 'move' | 'bump' | 'won' | 'rewind' | 'lost';

export function act(s: State, m: Move): Ev {
  if (s.over) return 'bump';
  const lv = LEVELS[s.level]!;
  const before = now(s);
  s.cur.push(m);
  const after = now(s);
  const me = after.bodies[after.bodies.length - 1]!;
  const was = before.bodies[before.bodies.length - 1]!;
  if (at(lv, me.x, me.y) === 'E') {
    s.over = 'won';
    return 'won';
  }
  if (s.cur.length >= lv.turns) return rewind(s);
  return m !== 'W' && me.x === was.x && me.y === was.y ? 'bump' : 'move';
}

/** End this loop now: the rest of it is spent waiting, and a new self starts. */
export function rewind(s: State): Ev {
  if (s.over) return 'bump';
  const lv = LEVELS[s.level]!;
  if (s.past.length + 1 >= lv.loops) {
    s.over = 'lost';
    return 'lost';
  }
  s.past.push(s.cur);
  s.cur = [];
  return 'rewind';
}

export interface Career {
  solved: boolean[];
  clean: boolean[]; // solved without undo or restart
}
export const newCareer = (): Career => ({ solved: LEVELS.map(() => false), clean: LEVELS.map(() => false) });
export const unlockedTo = (c: Career) => Math.min(LEVELS.length - 1, c.solved.filter(Boolean).length);
export const score = (c: Career) => c.solved.filter(Boolean).length * 100 + c.clean.filter(Boolean).length * 50;
export function settle(c: Career, s: State, clean: boolean) {
  if (s.over !== 'won') return;
  c.solved[s.level] = true;
  if (clean) c.clean[s.level] = true;
}

export function undo(s: State) {
  if (s.over === 'lost') {
    s.over = null;
    if (s.cur.length < LEVELS[s.level]!.turns) return;
  }
  if (s.cur.length) s.cur.pop();
  else if (s.past.length) s.cur = s.past.pop()!;
}


