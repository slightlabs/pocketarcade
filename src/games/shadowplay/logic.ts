/**
 * Shadowplay: hold cut-out pieces between a lamp and the wall so their shadows make a figure. A piece nearer the
 * lamp casts a bigger, softer shadow. Each figure is built from the same pieces you are given, so every one can be
 * matched; the match is judged by sampling the wall on a grid.
 */
export const WALL = 300;
export const SIZES = [0.75, 1, 1.25, 1.5, 2, 2.5, 3]; // shadow magnification per depth step
export const UNIT = 24; // shadow half-size at magnification 1
export const SNAP = 6;
export const GOAL = 0.86;

export type Shape = 'circle' | 'half' | 'tri' | 'square' | 'rect' | 'diamond';
export const SHAPES: Record<Shape, [number, number][]> = {
  circle: Array.from({ length: 24 }, (_, i) => [Math.cos((i / 24) * Math.PI * 2), Math.sin((i / 24) * Math.PI * 2)] as [number, number]),
  half: Array.from({ length: 13 }, (_, i) => [Math.cos((i / 12) * Math.PI), -Math.sin((i / 12) * Math.PI)] as [number, number]),
  tri: [
    [0, -1],
    [1, 0.8],
    [-1, 0.8],
  ],
  square: [
    [-0.85, -0.85],
    [0.85, -0.85],
    [0.85, 0.85],
    [-0.85, 0.85],
  ],
  rect: [
    [-1, -0.45],
    [1, -0.45],
    [1, 0.45],
    [-1, 0.45],
  ],
  diamond: [
    [0, -1],
    [0.7, 0],
    [0, 1],
    [-0.7, 0],
  ],
};

export interface Piece {
  shape: Shape;
  x: number; // shadow centre on the wall
  y: number;
  size: number; // index into SIZES
  rot: number; // eighths of a turn
}
export interface Figure {
  name: number; // index into the strings' names
  pieces: Piece[];
}

const P = (shape: Shape, x: number, y: number, size: number, rot = 0): Piece => ({ shape, x, y, size, rot });
/** Twenty-four figures, roughly easiest first. */
export const FIGURES: Figure[] = [
  { name: 0, pieces: [P('circle', 150, 150, 4)] },
  { name: 1, pieces: [P('square', 150, 180, 3), P('tri', 150, 120, 3)] },
  { name: 2, pieces: [P('tri', 150, 120, 4), P('rect', 150, 174, 1, 2)] },
  { name: 3, pieces: [P('tri', 150, 186, 3, 4), P('circle', 150, 132, 2)] },
  { name: 4, pieces: [P('circle', 150, 192, 4), P('circle', 150, 120, 2)] },
  { name: 5, pieces: [P('half', 150, 156, 4), P('rect', 150, 174, 1, 2)] },
  { name: 6, pieces: [P('half', 150, 186, 4, 4), P('tri', 156, 156, 3)] },
  { name: 7, pieces: [P('rect', 132, 150, 3), P('tri', 186, 150, 2, 2)] },
  { name: 8, pieces: [P('circle', 150, 162, 4), P('tri', 120, 102, 1), P('tri', 180, 102, 1)] },
  { name: 9, pieces: [P('circle', 132, 150, 3), P('tri', 192, 150, 2, 6)] },
  { name: 10, pieces: [P('diamond', 150, 150, 4), P('rect', 150, 216, 1, 2), P('rect', 150, 222, 1)] },
  { name: 11, pieces: [P('rect', 150, 156, 3, 2), P('tri', 150, 96, 2), P('tri', 120, 204, 1), P('tri', 180, 204, 1)] },
  { name: 12, pieces: [P('half', 138, 168, 4, 4), P('circle', 186, 150, 1), P('tri', 216, 150, 0, 2)] },
  { name: 13, pieces: [P('circle', 150, 186, 3), P('circle', 150, 120, 2), P('rect', 132, 78, 1, 2), P('rect', 168, 78, 1, 2)] },
  { name: 14, pieces: [P('rect', 150, 186, 4), P('square', 144, 144, 2), P('circle', 114, 216, 1), P('circle', 186, 216, 1)] },
  { name: 15, pieces: [P('circle', 108, 150, 2), P('rect', 168, 150, 3), P('square', 216, 168, 0), P('square', 192, 168, 0)] },
  { name: 16, pieces: [P('square', 150, 174, 4), P('square', 108, 114, 1), P('square', 150, 114, 1), P('square', 192, 114, 1)] },
  { name: 17, pieces: [P('circle', 150, 144, 4), P('tri', 150, 210, 2, 4), P('rect', 150, 246, 1)] },
  { name: 18, pieces: [P('half', 150, 126, 5), P('rect', 150, 156, 2, 2)] },
  { name: 19, pieces: [P('tri', 114, 150, 3, 2), P('tri', 186, 150, 3, 6), P('square', 150, 150, 0)] },
  { name: 20, pieces: [P('circle', 150, 168, 4), P('circle', 108, 108, 2), P('circle', 192, 108, 2)] },
  { name: 21, pieces: [P('tri', 150, 96, 3), P('tri', 150, 150, 4), P('tri', 150, 204, 5), P('rect', 150, 252, 0, 2)] },
  { name: 22, pieces: [P('half', 150, 192, 5, 4), P('rect', 150, 156, 3, 2), P('tri', 180, 126, 2, 1)] },
  { name: 23, pieces: [P('circle', 156, 168, 3), P('rect', 150, 210, 4), P('circle', 210, 198, 1), P('rect', 210, 168, 0, 2)] },
];
export const LEVELS = FIGURES.length;

/** The shadow outline of a piece, in wall coordinates. */
export function outline(p: Piece): [number, number][] {
  const m = SIZES[p.size]! * UNIT;
  const a = (p.rot * Math.PI) / 4;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return SHAPES[p.shape].map(([x, y]) => [p.x + (x * c - y * s) * m, p.y + (x * s + y * c) * m]);
}
function inside(poly: [number, number][], x: number, y: number) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]!;
    const [xj, yj] = poly[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}
const GRID = 60;
/** Which wall samples are in shadow. */
export function raster(ps: Piece[]): Uint8Array {
  const out = new Uint8Array(GRID * GRID);
  const polys = ps.map(outline);
  for (let j = 0; j < GRID; j++)
    for (let i = 0; i < GRID; i++) {
      const x = ((i + 0.5) / GRID) * WALL;
      const y = ((j + 0.5) / GRID) * WALL;
      if (polys.some((poly) => inside(poly, x, y))) out[j * GRID + i] = 1;
    }
  return out;
}
/** Overlap of two shadows: intersection over union. */
export function overlap(a: Uint8Array, b: Uint8Array): number {
  let inter = 0;
  let uni = 0;
  for (let i = 0; i < a.length; i++) {
    if (a[i] && b[i]) inter++;
    if (a[i] || b[i]) uni++;
  }
  return uni ? inter / uni : 1;
}

/** The pieces handed to you: same shapes, laid out in the tray, mid-size, upright. */
export function startPieces(f: Figure): Piece[] {
  return f.pieces.map((p, i) => ({ shape: p.shape, x: 40 + ((i * 70) % 240), y: 260, size: 1, rot: 0 }));
}

export const clampPiece = (p: Piece) => {
  p.x = Math.max(0, Math.min(WALL, Math.round(p.x / SNAP) * SNAP));
  p.y = Math.max(0, Math.min(WALL, Math.round(p.y / SNAP) * SNAP));
  p.size = Math.max(0, Math.min(SIZES.length - 1, p.size));
  p.rot = ((p.rot % 8) + 8) % 8;
};

export interface Career {
  stars: number[];
}
export const newCareer = (): Career => ({ stars: Array(LEVELS).fill(0) });
/** Three stars without peeking at the outline; two with. */
export const starsFor = (peeked: boolean) => (peeked ? 2 : 3);
export const unlockedTo = (c: Career) => {
  const i = c.stars.findIndex((s) => s === 0);
  return i < 0 ? LEVELS - 1 : i;
};
export const score = (c: Career) => c.stars.reduce((a, b) => a + b, 0) * 100;
