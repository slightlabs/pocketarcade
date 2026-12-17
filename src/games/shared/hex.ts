/** Rows of pointy-top hexes, every other row shifted half a hex right. */
export interface HexGrid {
  cols: number;
  rows: number;
  /** Neighbours of each cell. */
  near: number[][];
  /** Steps between two cells, ignoring what is in the way. */
  far(a: number, b: number): number;
  /** Centre of a cell for hexes of radius r, from the top left corner of the board. */
  at(c: number, r: number): [number, number];
}
export function hexGrid(cols: number, rows: number): HexGrid {
  const cube = (c: number): [number, number] => {
    const y = Math.floor(c / cols);
    return [(c % cols) - ((y - (y & 1)) >> 1), y];
  };
  const far = (a: number, b: number) => {
    const [q, r] = cube(a);
    const [s, t] = cube(b);
    return Math.max(Math.abs(q - s), Math.abs(r - t), Math.abs(q + r - s - t));
  };
  const all = Array.from({ length: cols * rows }, (_, i) => i);
  const near = all.map((c) => {
    const y = Math.floor(c / cols);
    const x = c % cols;
    const o = y & 1;
    return [[x + 1, y], [x - 1, y], [x - 1 + o, y - 1], [x + o, y - 1], [x - 1 + o, y + 1], [x + o, y + 1]].filter(([a, b]) => a! >= 0 && b! >= 0 && a! < cols && b! < rows).map(([a, b]) => b! * cols + a!);
  });
  return { cols, rows, near, far, at: (c, r) => [((c % cols) + 0.5 + (Math.floor(c / cols) & 1) / 2) * r * 1.732, r + Math.floor(c / cols) * r * 1.5] };
}
