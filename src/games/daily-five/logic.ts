/**
 * Daily Five rules: find a hidden five-letter word in six guesses.
 *
 * - Each guess must be five letters (and a known word, where a word list is
 *   given). After a guess every letter is marked: `hit` (right letter, right
 *   place), `near` (in the word, elsewhere) or `miss`. Repeated letters are
 *   only marked as often as they appear in the answer, hits first.
 * - Points for a win: 100 for each guess left over, plus 100 (600 for a
 *   first-guess win, 100 on the sixth). A miss scores 0.
 */
export const LETTERS = 5;
export const TRIES = 6;

export type Mark = 'hit' | 'near' | 'miss';

export interface FiveState {
  answer: string;
  guesses: string[];
  marks: Mark[][];
  current: string;
  won: boolean;
  lost: boolean;
  score: number;
}

export function createFiveState(answer: string): FiveState {
  return { answer: answer.toUpperCase(), guesses: [], marks: [], current: '', won: false, lost: false, score: 0 };
}

/** Mark a guess against the answer. */
export function markGuess(guess: string, answer: string): Mark[] {
  const marks: Mark[] = new Array<Mark>(guess.length).fill('miss');
  const left = new Map<string, number>();
  for (let i = 0; i < answer.length; i++) {
    if (guess[i] === answer[i]) marks[i] = 'hit';
    else left.set(answer[i]!, (left.get(answer[i]!) ?? 0) + 1);
  }
  for (let i = 0; i < guess.length; i++) {
    if (marks[i] === 'hit') continue;
    const n = left.get(guess[i]!) ?? 0;
    if (n > 0) {
      marks[i] = 'near';
      left.set(guess[i]!, n - 1);
    }
  }
  return marks;
}

const over = (s: FiveState) => s.won || s.lost;

export function typeLetter(s: FiveState, letter: string): boolean {
  if (over(s) || s.current.length >= LETTERS || !/^[A-Z]$/.test(letter)) return false;
  s.current += letter;
  return true;
}

export function eraseLetter(s: FiveState): boolean {
  if (over(s) || !s.current) return false;
  s.current = s.current.slice(0, -1);
  return true;
}

export type SubmitResult = { ok: true; marks: Mark[] } | { ok: false; reason: 'short' | 'unknown' | 'over' };

/** Enter the current guess. `isWord` checks it against the word list. */
export function submitGuess(s: FiveState, isWord: (w: string) => boolean): SubmitResult {
  if (over(s)) return { ok: false, reason: 'over' };
  if (s.current.length < LETTERS) return { ok: false, reason: 'short' };
  if (!isWord(s.current)) return { ok: false, reason: 'unknown' };
  const marks = markGuess(s.current, s.answer);
  s.guesses.push(s.current);
  s.marks.push(marks);
  s.current = '';
  if (marks.every((m) => m === 'hit')) {
    s.won = true;
    s.score = (TRIES - s.guesses.length + 1) * 100;
  } else if (s.guesses.length >= TRIES) s.lost = true;
  return { ok: true, marks };
}

/** The best mark each letter has earned so far (for colouring the keyboard). */
export function letterMarks(s: FiveState): Map<string, Mark> {
  const rank: Record<Mark, number> = { miss: 0, near: 1, hit: 2 };
  const out = new Map<string, Mark>();
  s.guesses.forEach((g, r) => {
    for (let i = 0; i < g.length; i++) {
      const m = s.marks[r]![i]!;
      const had = out.get(g[i]!);
      if (!had || rank[m] > rank[had]) out.set(g[i]!, m);
    }
  });
  return out;
}

/** Split a packed list (fixed-length words, no separators). */
export function unpack(packed: string, len = LETTERS): string[] {
  const out: string[] = [];
  for (let i = 0; i + len <= packed.length; i += len) out.push(packed.slice(i, i + len));
  return out;
}

/** Days from 2026-01-01 (the first daily) to `day` ('YYYY-MM-DD'). */
export function dayNumber(day: string): number {
  const [y, m, d] = day.split('-').map(Number);
  return Math.round((Date.UTC(y!, m! - 1, d!) - Date.UTC(2026, 0, 1)) / 86_400_000);
}

/**
 * The answer for a daily puzzle: the list in a fixed shuffled order, one word
 * a day, so no word comes back until the whole list has been used.
 */
export function dailyAnswer(answers: string[], day: string): string {
  const order = answers.map((_, i) => i);
  let a = 20260101;
  const rnd = () => {
    a = (a * 1103515245 + 12345) % 2147483648;
    return a / 2147483648;
  };
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  const n = ((dayNumber(day) % answers.length) + answers.length) % answers.length;
  return answers[order[n]!]!;
}

/** A spoiler-free result: one row of circles per guess. */
export function shareGrid(s: FiveState): string {
  const dot: Record<Mark, string> = { hit: '🟢', near: '🟡', miss: '⚫' };
  return s.marks.map((row) => row.map((m) => dot[m]).join('')).join('\n');
}
