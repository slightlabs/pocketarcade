/**
 * Colour by Number: paint each numbered cell with its colour to reveal a
 * pixel picture.
 *
 * - Pictures are small original pixel drawings, written as rows of letters;
 *   each letter maps to a colour, numbered in the order listed.
 * - Painting a cell the wrong colour counts as a slip; it can be painted
 *   over. Points: the size's base, plus the same again minus 10% of the base
 *   per slip, so careful painting doubles the score.
 */

export interface Design {
  id: string;
  rows: string[];
  /** Letter → colour, in number order. */
  palette: [string, string][];
}

export type Size = 'small' | 'big';

export const DESIGNS: Record<Size, Design[]> = {
  small: [
    {
      id: 'heart',
      rows: ['.RRR..RRR.', 'RRPRRRRRRR', 'RPRRRRRRRR', 'RRRRRRRRRR', 'RRRRRRRRRR', '.RRRRRRRR.', '..RRRRRR..', '...RRRR...', '....RR....', '..........'],
      palette: [
        ['.', '#fdf2f8'],
        ['R', '#e11d48'],
        ['P', '#fda4af'],
      ],
    },
    {
      id: 'fish',
      rows: ['.......W..', '.........W', '...OOO....', '.OOOOOO..O', 'OOKOOOOOOO', 'OOOOOOOOOO', '.OOOOOO..O', '...OOO....', '.G......G.', '.GG....GG.'],
      palette: [
        ['.', '#38bdf8'],
        ['O', '#f97316'],
        ['K', '#111827'],
        ['W', '#e0f2fe'],
        ['G', '#16a34a'],
      ],
    },
    {
      id: 'mushroom',
      rows: ['...RRRR...', '.RRWRRRRR.', 'RRWWRRRWRR', 'RRRRRRWWRR', 'RWRRRRRRRR', '.RRRRRRRR.', '...SSSS...', '...SSSS...', '..SSSSSS..', 'GGGGGGGGGG'],
      palette: [
        ['.', '#e0f2fe'],
        ['R', '#dc2626'],
        ['W', '#ffffff'],
        ['S', '#fde68a'],
        ['G', '#22c55e'],
      ],
    },
    {
      id: 'house',
      rows: ['....RR....', '...RRRR...', '..RRRRRR..', '.RRRRRRRR.', 'RRRRRRRRRR', '.YYYYYYYY.', '.YWWYYWWY.', '.YYYYDDYY.', '.YYYYDDYY.', 'GGGGGGGGGG'],
      palette: [
        ['.', '#bae6fd'],
        ['R', '#b91c1c'],
        ['Y', '#fde047'],
        ['W', '#3b82f6'],
        ['D', '#78350f'],
        ['G', '#22c55e'],
      ],
    },
  ],
  big: [
    {
      id: 'rocket',
      rows: [
        '......RR......',
        '.....RRRR.....',
        '....RRRRRR....',
        '....WWWWWW....',
        '....WWBBWW....',
        '.S..WBBBBW..S.',
        '....WWBBWW....',
        '....WWWWWW....',
        '....WWWWWW....',
        '...RWWWWWWR...',
        '..RRWWWWWWRR..',
        '..RR.FFFF.RR..',
        '......FF......',
        '.S....FF....S.',
      ],
      palette: [
        ['.', '#1e1b4b'],
        ['R', '#ef4444'],
        ['W', '#f1f5f9'],
        ['B', '#38bdf8'],
        ['S', '#fde047'],
        ['F', '#fb923c'],
      ],
    },
    {
      id: 'tree',
      rows: [
        '.....GGGG.....',
        '...GGGGGGGG...',
        '..GGRGGGGDGG..',
        '.GGGGGGRGGGGG.',
        '.GDGGGGGGGGRG.',
        'GGGGRGGDGGGGGG',
        'GGGGGGGGGGRGGG',
        '.GGDGGGGGGGGG.',
        '..GGGGRGGGGG..',
        '....GGTTGG....',
        '......TT......',
        '......TT......',
        '.....TTTT.....',
        'LLLLLLLLLLLLLL',
      ],
      palette: [
        ['.', '#e0f2fe'],
        ['G', '#22c55e'],
        ['D', '#15803d'],
        ['R', '#ef4444'],
        ['T', '#92400e'],
        ['L', '#a3e635'],
      ],
    },
    {
      id: 'cat',
      rows: [
        '.O..........O.',
        '.OO........OO.',
        '.OPO......OPO.',
        '.OPPOOOOOOPPO.',
        '.OOOOOOOOOOOO.',
        'OOOOOOOOOOOOOO',
        'OOGGKOOOOKGGOO',
        'OOGGKOOOOKGGOO',
        'OOOOOOOOOOOOOO',
        'OOOWWWPPWWWOOO',
        '.OOWWWWWWWWOO.',
        '.OOOWWWWWWOOO.',
        '..OOOOOOOOOO..',
        '....OOOOOO....',
      ],
      palette: [
        ['.', '#ede9fe'],
        ['O', '#f59e0b'],
        ['P', '#f9a8d4'],
        ['G', '#4ade80'],
        ['K', '#111827'],
        ['W', '#fffbeb'],
      ],
    },
    {
      id: 'sailboat',
      rows: [
        '..........SS..',
        '.....T....SS..',
        '.....TW.......',
        '.....TWW......',
        '....YTWWW.....',
        '...YYTWWWW....',
        '..YYYTWWWWW...',
        '.YYYYTWWWWWW..',
        '.....T........',
        'RRRRRRRRRRRRRR',
        '.RRRRRRRRRRRR.',
        '..RRRRRRRRRR..',
        'BBBBBBBBBBBBBB',
        'BCBBBCBBBBCBBB',
      ],
      palette: [
        ['.', '#bae6fd'],
        ['S', '#facc15'],
        ['T', '#78350f'],
        ['W', '#ffffff'],
        ['Y', '#fb7185'],
        ['R', '#2563eb'],
        ['B', '#0e7490'],
        ['C', '#67e8f9'],
      ],
    },
  ],
};

export const BASE: Record<Size, number> = { small: 60, big: 120 };

/** The colour number (1-based) for every cell, row by row. */
export function numbers(d: Design): number[] {
  const index = new Map(d.palette.map(([ch], k) => [ch, k + 1]));
  return d.rows.flatMap((row) => [...row].map((ch) => index.get(ch) ?? 0));
}

/** Pick a design, avoiding the last one shown. */
export function pickDesign(size: Size, rng: () => number, last?: string): Design {
  const list = DESIGNS[size].filter((d) => d.id !== last);
  return list[Math.floor(rng() * list.length)]!;
}

export const complete = (target: number[], painted: number[]) => target.every((t, i) => painted[i] === t);

export function points(size: Size, slips: number): number {
  const base = BASE[size];
  return base + Math.max(0, base - Math.round(base * 0.1 * slips));
}
