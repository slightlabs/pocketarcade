/** Vaultbreaker: crack a code of symbols from how close each guess was. */
export interface Band {
  slots: number;
  symbols: number;
  /** Whether a symbol may appear twice. */
  repeats: boolean;
  /** Guesses for three stars. */
  par: number;
}
export function bandFor(level: number): Band {
  if (level < 4) return { slots: 3, symbols: 4, repeats: false, par: 4 };
  if (level < 9) return { slots: 3, symbols: 5 + (level > 6 ? 1 : 0), repeats: false, par: 5 };
  if (level < 14) return { slots: 4, symbols: 5, repeats: false, par: 5 };
  if (level < 18) return { slots: 4, symbols: 6, repeats: false, par: 5 };
  if (level < 23) return { slots: 4, symbols: 6, repeats: true, par: 5 };
  if (level < 27) return { slots: 5, symbols: 6, repeats: true, par: 6 };
  return { slots: 5, symbols: 7, repeats: true, par: 6 };
}
export const maxGuesses = (b: Band) => Math.min(9, b.par + 3);

export type Code = number[];
export function allCodes(b: Band): Code[] {
  let out: Code[] = [[]];
  for (let i = 0; i < b.slots; i++) out = out.flatMap((c) => Array.from({ length: b.symbols }, (_, s) => s).filter((s) => b.repeats || !c.includes(s)).map((s) => [...c, s]));
  return out;
}
export interface Clue {
  /** Right symbol, right place. */
  exact: number;
  /** Right symbol, wrong place. */
  near: number;
}
export function clue(guess: Code, secret: Code): Clue {
  let exact = 0;
  const g: number[] = [];
  const s: number[] = [];
  guess.forEach((v, i) => {
    if (v === secret[i]) exact++;
    else {
      g[v] = (g[v] ?? 0) + 1;
      s[secret[i]!] = (s[secret[i]!] ?? 0) + 1;
    }
  });
  return { exact, near: g.reduce((n, c, v) => n + Math.min(c ?? 0, s[v] ?? 0), 0) };
}
export interface Guess {
  code: Code;
  clue: Clue;
}
/** The codes that agree with a clue. */
export const narrow = (codes: Code[], g: Guess) =>
  codes.filter((c) => {
    const k = clue(g.code, c);
    return k.exact === g.clue.exact && k.near === g.clue.near;
  });

/** Stars by guesses taken; 0 if the vault stayed shut. */
export const starsFor = (guesses: number, solved: boolean, par: number) => (!solved ? 0 : guesses <= par ? 3 : guesses === par + 1 ? 2 : 1);
