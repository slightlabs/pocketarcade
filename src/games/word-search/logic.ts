/**
 * Word Search rules.
 *
 * - A themed list of words is hidden in a grid of letters. Drag along a line
 *   (or tap the first letter, then the last) to circle a word.
 * - Easy: words run right and down. Normal adds diagonals. Hard adds
 *   backwards in every direction.
 * - Points: 10 per letter found; a time bonus when all are found. A hint
 *   lights up the first letter of a word for 30 points.
 */
import type { Difficulty } from '../shared/difficulty';

export const THEMES: Theme[] = [
  { name: 'Animals', words: ['TIGER', 'ZEBRA', 'PANDA', 'OTTER', 'MOOSE', 'CAMEL', 'KOALA', 'LLAMA', 'RABBIT', 'BADGER', 'FALCON', 'TURTLE', 'BEAVER', 'GIRAFFE', 'DONKEY', 'WALRUS', 'LIZARD', 'HAMSTER'] },
  { name: 'Fruit', words: ['APPLE', 'MANGO', 'LEMON', 'GRAPE', 'PEACH', 'MELON', 'CHERRY', 'BANANA', 'ORANGE', 'PAPAYA', 'GUAVA', 'KIWI', 'PLUM', 'LIME', 'APRICOT', 'COCONUT', 'FIG', 'PEAR'] },
  { name: 'Space', words: ['PLANET', 'COMET', 'GALAXY', 'ORBIT', 'ROCKET', 'METEOR', 'NEBULA', 'MOON', 'STAR', 'SATURN', 'VENUS', 'MARS', 'COSMOS', 'ECLIPSE', 'GRAVITY', 'ASTEROID', 'LUNAR', 'SOLAR'] },
  { name: 'Ocean', words: ['WHALE', 'CORAL', 'SHARK', 'SQUID', 'WAVES', 'TIDE', 'REEF', 'SHELL', 'DOLPHIN', 'OYSTER', 'LOBSTER', 'SEAWEED', 'ISLAND', 'ANCHOR', 'HARBOR', 'PEARL', 'CRAB', 'SALT'] },
  { name: 'Weather', words: ['STORM', 'CLOUD', 'RAIN', 'SNOW', 'WIND', 'SUNNY', 'FOGGY', 'THUNDER', 'FROST', 'HAIL', 'BREEZE', 'RAINBOW', 'MIST', 'SLEET', 'DRIZZLE', 'HUMID', 'CHILLY', 'GUST'] },
  { name: 'Sports', words: ['SOCCER', 'TENNIS', 'HOCKEY', 'GOLF', 'RUGBY', 'BOXING', 'ROWING', 'SKIING', 'CRICKET', 'KARATE', 'CYCLING', 'DIVING', 'ARCHERY', 'SURFING', 'POLO', 'JUDO', 'RELAY', 'SPRINT'] },
  { name: 'Kitchen', words: ['SPOON', 'FORK', 'KNIFE', 'PLATE', 'BOWL', 'OVEN', 'KETTLE', 'TOASTER', 'BLENDER', 'LADLE', 'WHISK', 'GRATER', 'SKILLET', 'TEAPOT', 'MUG', 'SIEVE', 'APRON', 'TONGS'] },
  { name: 'Music', words: ['PIANO', 'GUITAR', 'DRUMS', 'VIOLIN', 'FLUTE', 'CELLO', 'HARP', 'TRUMPET', 'CHORUS', 'MELODY', 'RHYTHM', 'TEMPO', 'BANJO', 'TUBA', 'OBOE', 'LYRICS', 'SONG', 'BASS'] },
  { name: 'Travel', words: ['TICKET', 'PASSPORT', 'TRAIN', 'PLANE', 'HOTEL', 'BEACH', 'MAP', 'LUGGAGE', 'CRUISE', 'JOURNEY', 'COMPASS', 'BRIDGE', 'CASTLE', 'MUSEUM', 'VALLEY', 'CAMPING', 'ROUTE', 'TAXI'] },
  { name: 'Garden', words: ['TULIP', 'DAISY', 'ROSE', 'SEEDS', 'SHOVEL', 'HEDGE', 'FENCE', 'LILY', 'ORCHID', 'POPPY', 'CARROT', 'POTATO', 'SPROUT', 'BLOSSOM', 'COMPOST', 'MEADOW', 'IVY', 'MOSS'] },
];

export const SETTINGS: Record<Difficulty, { size: number; words: number; dirs: [number, number][] }> = {
  easy: { size: 8, words: 6, dirs: [[1, 0], [0, 1]] },
  normal: { size: 10, words: 8, dirs: [[1, 0], [0, 1], [1, 1], [1, -1]] },
  hard: {
    size: 11,
    words: 10,
    dirs: [[1, 0], [0, 1], [1, 1], [1, -1], [-1, 0], [0, -1], [-1, -1], [-1, 1]],
  },
};

export const FILL = 'EEEEAAAIIIOOONNRRSSTTLLDDUCMPGHBYFWKV';

export interface Theme {
  name: string;
  words: string[];
}

export interface Placed {
  word: string;
  c: number;
  r: number;
  dc: number;
  dr: number;
  found: boolean;
  color: number;
}

export interface WordState {
  size: number;
  grid: string[];
  theme: string;
  words: Placed[];
  score: number;
  time: number;
  hints: number;
  hinted: number; // index of the word whose first letter is lit, or -1
  done: boolean;
  difficulty: Difficulty;
}

const shuffled = <T>(a: T[], rng: () => number) => {
  const out = a.slice();
  for (let k = out.length - 1; k > 0; k--) {
    const j = Math.floor(rng() * (k + 1));
    [out[k], out[j]] = [out[j]!, out[k]!];
  }
  return out;
};

function tryBuild(rng: () => number, d: Difficulty, theme: Theme, fill: string): WordState | null {
  const { size, words: count, dirs } = SETTINGS[d];
  const grid = new Array<string>(size * size).fill('');
  const pick = shuffled(theme.words.filter((w) => w.length <= size), rng).slice(0, count);
  pick.sort((a, b) => b.length - a.length);
  const placed: Placed[] = [];
  for (const word of pick) {
    let ok = false;
    for (let tries = 0; tries < 300 && !ok; tries++) {
      const [dc, dr] = dirs[Math.floor(rng() * dirs.length)]!;
      const c = Math.floor(rng() * size);
      const r = Math.floor(rng() * size);
      const ec = c + dc * (word.length - 1);
      const er = r + dr * (word.length - 1);
      if (ec < 0 || ec >= size || er < 0 || er >= size) continue;
      let fits = true;
      for (let k = 0; k < word.length && fits; k++) {
        const cell = grid[(r + dr * k) * size + c + dc * k];
        if (cell && cell !== word[k]) fits = false;
      }
      if (!fits) continue;
      for (let k = 0; k < word.length; k++) grid[(r + dr * k) * size + c + dc * k] = word[k]!;
      placed.push({ word, c, r, dc, dr, found: false, color: placed.length });
      ok = true;
    }
    if (!ok) return null;
  }
  for (let i = 0; i < grid.length; i++) if (!grid[i]) grid[i] = fill[Math.floor(rng() * fill.length)]!;
  placed.sort((a, b) => a.word.localeCompare(b.word));
  return { size, grid, theme: theme.name, words: placed, score: 0, time: 0, hints: 0, hinted: -1, done: false, difficulty: d };
}

/** A new puzzle; other languages pass their own themes and filler letters. */
export function createWordState(rng: () => number, difficulty: Difficulty = 'normal', themes: Theme[] = THEMES, fill = FILL): WordState {
  for (;;) {
    const theme = themes[Math.floor(rng() * themes.length)]!;
    const s = tryBuild(rng, difficulty, theme, fill);
    if (s) return s;
  }
}

/** Snap a drag from a to b onto one of the 8 directions; returns the cells. */
export function lineCells(size: number, c0: number, r0: number, c1: number, r1: number): { c: number; r: number }[] {
  const dx = c1 - c0;
  const dy = r1 - r0;
  if (!dx && !dy) return [{ c: c0, r: r0 }];
  const angle = Math.round(Math.atan2(dy, dx) / (Math.PI / 4));
  const dc = Math.round(Math.cos((angle * Math.PI) / 4));
  const dr = Math.round(Math.sin((angle * Math.PI) / 4));
  const len = Math.max(Math.abs(dx), Math.abs(dy));
  const out: { c: number; r: number }[] = [];
  for (let k = 0; k <= len; k++) {
    const c = c0 + dc * k;
    const r = r0 + dr * k;
    if (c < 0 || c >= size || r < 0 || r >= size) break;
    out.push({ c, r });
  }
  return out;
}

export function timeBonus(s: WordState): number {
  const mult = { easy: 1, normal: 1.5, hard: 2 }[s.difficulty];
  return Math.round(Math.max(50, 600 - s.time) * mult);
}

/** Check a selected line; marks the word found and returns its index, or -1. */
export function submit(s: WordState, cells: { c: number; r: number }[]): number {
  if (s.done || cells.length < 2) return -1;
  const first = cells[0]!;
  const last = cells[cells.length - 1]!;
  const i = s.words.findIndex((w) => {
    if (w.found || w.word.length !== cells.length) return false;
    const ec = w.c + w.dc * (w.word.length - 1);
    const er = w.r + w.dr * (w.word.length - 1);
    return (first.c === w.c && first.r === w.r && last.c === ec && last.r === er) || (last.c === w.c && last.r === w.r && first.c === ec && first.r === er);
  });
  // Also accept the same letters on a different line (a word that happens to appear twice).
  const text = cells.map(({ c, r }) => s.grid[r * s.size + c]).join('');
  const j = i >= 0 ? i : s.words.findIndex((w) => !w.found && (w.word === text || [...w.word].reverse().join('') === text));
  if (j < 0) return -1;
  s.words[j]!.found = true;
  if (j !== i) Object.assign(s.words[j]!, { c: first.c, r: first.r, dc: Math.sign(last.c - first.c), dr: Math.sign(last.r - first.r) });
  if (s.hinted === j) s.hinted = -1;
  s.score += s.words[j]!.word.length * 10;
  if (s.words.every((w) => w.found)) {
    s.done = true;
    s.score += timeBonus(s);
  }
  return j;
}

export function hint(s: WordState): number {
  if (s.done) return -1;
  const left = s.words.map((w, i) => (w.found ? -1 : i)).filter((i) => i >= 0);
  if (!left.length) return -1;
  s.hinted = left[s.hints % left.length]!;
  s.hints++;
  s.score = Math.max(0, s.score - 30);
  return s.hinted;
}
