import type { Difficulty } from '../shared/difficulty';

/**
 * Pattern Sense rules (IQ-style reasoning):
 * - Each question is either a number sequence ("what comes next?") or a 3×3
 *   grid of figures with the last one missing. Pick the answer from four.
 * - Every third correct answer raises the level, which brings in harder rules.
 * - Three wrong answers end the run. Each answer shows the rule behind it.
 */

export const MAX_LEVEL = 8;
export const LIVES = 3;

export interface Figure {
  /** Index into SHAPES. */
  shape: number;
  /** 1–3 copies. */
  count: number;
  /** 0 solid, 1 outline, 2 striped. */
  fill: number;
}

export const SHAPES = ['circle', 'triangle', 'square', 'diamond'] as const;
export const FILLS = ['solid', 'outline', 'striped'] as const;

export interface SeqQuestion {
  kind: 'seq';
  terms: number[];
  options: number[];
  answer: number;
  explain: string;
}

export interface GridQuestion {
  kind: 'grid';
  /** Nine figures in reading order; the last is the hidden answer. */
  cells: Figure[];
  options: Figure[];
  answer: number;
  explain: string;
}

export type Question = SeqQuestion | GridQuestion;

const int = (rng: () => number, lo: number, hi: number) => lo + Math.floor(rng() * (hi - lo + 1));
const pick = <T>(arr: readonly T[], rng: () => number): T => arr[Math.floor(rng() * arr.length)]!;

function shuffle<T>(arr: T[], rng: () => number): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j]!, arr[i]!];
  }
  return arr;
}

// ---------------------------------------------------------------- sequences

interface SeqRule {
  level: number;
  make(rng: () => number): { terms: number[]; explain: string } | null;
}

/** Six terms from a generator; the sixth is the answer. */
const run = (first: number, next: (prev: number[], i: number) => number, n = 6) => {
  const t = [first];
  for (let i = 1; i < n; i++) t.push(next(t, i));
  return t;
};

const SEQ_RULES: SeqRule[] = [
  {
    level: 1,
    make: (rng) => {
      const d = int(rng, 2, 6);
      return { terms: run(int(rng, 1, 12), (p) => p[p.length - 1]! + d), explain: `Each number is ${d} more than the one before.` };
    },
  },
  {
    level: 1,
    make: (rng) => {
      const d = int(rng, 2, 5);
      return { terms: run(d * 5 + int(rng, 5, 30), (p) => p[p.length - 1]! - d), explain: `Each number is ${d} less than the one before.` };
    },
  },
  {
    level: 2,
    make: (rng) => {
      const r = pick([2, 3], rng);
      return { terms: run(int(rng, 1, r === 2 ? 5 : 2), (p) => p[p.length - 1]! * r), explain: `Each number is ${r === 2 ? 'double' : 'three times'} the one before.` };
    },
  },
  {
    level: 2,
    make: (rng) => {
      const d = int(rng, 7, 15);
      return { terms: run(int(rng, 3, 40), (p) => p[p.length - 1]! + d), explain: `Each number is ${d} more than the one before.` };
    },
  },
  {
    level: 3,
    make: (rng) => {
      const a = int(rng, 1, 6);
      let b = int(rng, 1, 6);
      if (b === a) b = a + 2;
      return { terms: run(int(rng, 1, 10), (p, i) => p[p.length - 1]! + (i % 2 ? a : b)), explain: `The steps take turns: add ${a}, then add ${b}.` };
    },
  },
  {
    level: 3,
    make: (rng) => {
      const s = int(rng, 1, 5);
      return { terms: run(s * s, (_p, i) => (s + i) ** 2), explain: `These are square numbers: ${s}×${s}, ${s + 1}×${s + 1}, … ${s + 5}×${s + 5}.` };
    },
  },
  {
    level: 3,
    make: (rng) => {
      const d = int(rng, 1, 3);
      return { terms: run(int(rng, 1, 10), (p, i) => p[p.length - 1]! + d + i - 1), explain: `The gaps grow by one each time: +${d}, +${d + 1}, +${d + 2}, …` };
    },
  },
  {
    level: 4,
    make: (rng) => {
      const a = int(rng, 1, 4);
      const t = [a, a + int(rng, 0, 3)];
      while (t.length < 6) t.push(t[t.length - 1]! + t[t.length - 2]!);
      return { terms: t, explain: 'Each number is the sum of the two before it.' };
    },
  },
  {
    level: 4,
    make: (rng) => ({ terms: run(int(rng, 1, 4), (p) => p[p.length - 1]! * 2 + 1), explain: 'Each number is double the one before, plus 1.' }),
  },
  {
    level: 5,
    make: (rng) => {
      const a = int(rng, 2, 5);
      const b = int(rng, 1, 4);
      const x = int(rng, 1, 9);
      const y = int(rng, 20, 40);
      // Two sequences woven together: odd places climb, even places fall.
      const t = [x, y, x + a, y - b, x + 2 * a, y - 2 * b];
      return { terms: t, explain: `Two sequences take turns: one goes up by ${a}, the other down by ${b}.` };
    },
  },
  {
    level: 5,
    make: (rng) => {
      const s = int(rng, 1, 4);
      const tri = (n: number) => (n * (n + 1)) / 2;
      return { terms: run(tri(s), (_p, i) => tri(s + i)), explain: 'The gaps grow by one each time (these are triangle numbers).' };
    },
  },
  {
    level: 6,
    make: (rng) => {
      const primes = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43];
      const s = int(rng, 0, primes.length - 6);
      return { terms: primes.slice(s, s + 6), explain: 'These are prime numbers: each can only be divided by 1 and itself.' };
    },
  },
  {
    level: 6,
    make: (rng) => {
      const m = pick([2, 3], rng);
      const d = int(rng, 1, 3);
      return { terms: run(int(rng, 1, 3), (p, i) => (i % 2 ? p[p.length - 1]! * m : p[p.length - 1]! + d)), explain: `The steps take turns: multiply by ${m}, then add ${d}.` };
    },
  },
  {
    level: 7,
    make: (rng) => {
      const s = int(rng, 1, 3);
      return { terms: run(s ** 3, (_p, i) => (s + i) ** 3), explain: `These are cube numbers: ${s}×${s}×${s}, ${s + 1}×${s + 1}×${s + 1}, …` };
    },
  },
];

function seqDistractors(terms: number[], rng: () => number): number[] {
  const ans = terms[terms.length - 1]!;
  const prev = terms[terms.length - 2]!;
  const gap = ans - prev;
  const cands = shuffle([ans + 1, ans - 1, ans + 2, ans - 2, prev + (prev - terms[terms.length - 3]!), ans + gap, ans + 10, ans - 10, prev * 2], rng);
  const out: number[] = [];
  for (const c of cands) if (c > 0 && c !== ans && !out.includes(c) && out.length < 3) out.push(c);
  while (out.length < 3) out.push(ans + out.length + 3);
  return out;
}

export function makeSequence(rng: () => number, level: number): SeqQuestion {
  const rules = SEQ_RULES.filter((r) => r.level <= level);
  // Favour the rules that just unlocked so each level feels new.
  const fresh = rules.filter((r) => r.level >= level - 1);
  for (;;) {
    const rule = rng() < 0.6 && fresh.length ? pick(fresh, rng) : pick(rules, rng);
    const made = rule.make(rng);
    if (!made || made.terms.some((t) => t <= 0 || t > 9999)) continue;
    const answer = made.terms[made.terms.length - 1]!;
    const options = shuffle([answer, ...seqDistractors(made.terms, rng)], rng);
    return { kind: 'seq', terms: made.terms, options, answer: options.indexOf(answer), explain: made.explain };
  }
}

// ---------------------------------------------------------------- grids

/** How one attribute changes across the grid. */
export type AttrRule = 'same' | 'rows' | 'cols' | 'latin';
type Attr = 'shape' | 'count' | 'fill';

/** Value index (0–2) of a cell under a rule; `flip` mirrors the latin square. */
export function ruleValue(rule: AttrRule, r: number, c: number, flip: boolean): number {
  switch (rule) {
    case 'same':
      return 0;
    case 'rows':
      return r;
    case 'cols':
      return c;
    case 'latin':
      return flip ? (r - c + 3) % 3 : (r + c) % 3;
  }
}

const RULE_TEXT: Record<Attr, Record<AttrRule, string>> = {
  shape: { same: '', rows: 'each row keeps one shape', cols: 'each column keeps one shape', latin: 'every row has each shape once' },
  count: { same: '', rows: 'each row keeps the same number', cols: 'the count goes 1, 2, 3 across each row', latin: 'every row has 1, 2 and 3 once' },
  fill: { same: '', rows: 'each row keeps one fill', cols: 'each column keeps one fill', latin: 'every row has each fill once' },
};

function gridRules(level: number, rng: () => number): Record<Attr, AttrRule> {
  const attrs = shuffle<Attr>(['shape', 'count', 'fill'], rng);
  const simple = (): AttrRule => pick(['rows', 'cols'] as const, rng);
  const out: Record<Attr, AttrRule> = { shape: 'same', count: 'same', fill: 'same' };
  if (level <= 1) out[attrs[0]!] = simple();
  else if (level === 2) {
    out[attrs[0]!] = simple();
    out[attrs[1]!] = simple();
  } else if (level <= 4) {
    out[attrs[0]!] = 'latin';
    out[attrs[1]!] = simple();
  } else {
    out[attrs[0]!] = 'latin';
    out[attrs[1]!] = rng() < 0.5 ? 'latin' : simple();
    out[attrs[2]!] = simple();
  }
  return out;
}

const sameFigure = (a: Figure, b: Figure) => a.shape === b.shape && a.count === b.count && a.fill === b.fill;

export function makeGrid(rng: () => number, level: number): GridQuestion {
  const rules = gridRules(level, rng);
  const shapes = shuffle([0, 1, 2, 3], rng).slice(0, 3);
  const fills = shuffle([0, 1, 2], rng);
  const counts = rules.count === 'cols' ? [1, 2, 3] : shuffle([1, 2, 3], rng);
  const flip = { shape: rng() < 0.5, count: rng() < 0.5, fill: rng() < 0.5 };
  // 'same' attributes still need a value: use a random one of the three.
  const base = { shape: int(rng, 0, 2), count: int(rng, 0, 2), fill: int(rng, 0, 2) };
  const val = (a: Attr, r: number, c: number) => (rules[a] === 'same' ? base[a] : ruleValue(rules[a], r, c, flip[a]));
  const cells: Figure[] = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      cells.push({ shape: shapes[val('shape', r, c)]!, count: counts[val('count', r, c)]!, fill: fills[val('fill', r, c)]! });
    }
  }
  const answer = cells[8]!;
  // Wrong options each change one thing about the answer, preferring things that vary.
  const wrong: Figure[] = [];
  const varying = (['shape', 'count', 'fill'] as Attr[]).sort((a, b) => Number(rules[b] !== 'same') - Number(rules[a] !== 'same'));
  for (let guard = 0; wrong.length < 3 && guard < 100; guard++) {
    const attr = guard < 6 ? varying[guard % varying.length]! : pick(varying, rng);
    const f = { ...answer };
    // Only the puzzle's own three shapes, so a wrong option can't be ruled out just for being new.
    if (attr === 'shape') f.shape = pick(shapes.filter((s) => s !== answer.shape), rng);
    if (attr === 'count') f.count = pick([1, 2, 3].filter((s) => s !== answer.count), rng);
    if (attr === 'fill') f.fill = pick([0, 1, 2].filter((s) => s !== answer.fill), rng);
    if (!wrong.some((w) => sameFigure(w, f))) wrong.push(f);
  }
  const options = shuffle([answer, ...wrong], rng);
  const parts = (['shape', 'count', 'fill'] as Attr[]).filter((a) => rules[a] !== 'same').map((a) => RULE_TEXT[a][rules[a]]);
  const explain = parts.length ? `${parts.join('; ')}.` : '';
  return {
    kind: 'grid',
    cells,
    options,
    answer: options.findIndex((o) => sameFigure(o, answer)),
    explain: explain.charAt(0).toUpperCase() + explain.slice(1),
  };
}

export function makeQuestion(rng: () => number, level: number): Question {
  return rng() < 0.5 ? makeSequence(rng, level) : makeGrid(rng, level);
}

// ---------------------------------------------------------------- run state

export const START_LEVEL: Record<Difficulty, number> = { easy: 1, normal: 2, hard: 4 };

export interface RunState {
  startLevel: number;
  level: number;
  correct: number;
  lives: number;
  score: number;
  streak: number;
  over: boolean;
}

export const createRun = (diff: Difficulty): RunState => ({
  startLevel: START_LEVEL[diff],
  level: START_LEVEL[diff],
  correct: 0,
  lives: LIVES,
  score: 0,
  streak: 0,
  over: false,
});

export const pointsFor = (level: number, streak: number) => 10 * level + Math.min(streak, 5) * 2;

/** Record an answer; returns points gained. Mutates the run. */
export function answer(run: RunState, right: boolean): number {
  if (run.over) return 0;
  if (!right) {
    run.lives--;
    run.streak = 0;
    run.over = run.lives <= 0;
    return 0;
  }
  const pts = pointsFor(run.level, run.streak);
  run.score += pts;
  run.correct++;
  run.streak++;
  run.level = Math.min(MAX_LEVEL, run.startLevel + Math.floor(run.correct / 3));
  return pts;
}
