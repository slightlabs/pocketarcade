import type { GameMeta } from '../registry';

/**
 * "Challenge a friend": a link that carries everything needed to play the same
 * puzzles again (the random seed and the level) and the score to beat. Nothing
 * is stored anywhere else, so the score is only as honest as the sender.
 */
export interface Challenge {
  seed: number;
  /** The option it was played at, '' for games without any. */
  variant: string;
  score: number;
}

const MAX_SCORE = 1e9;

/** Letters, digits and dashes only: `<seed>-<score>[-<variant>]`, numbers in base 36. */
export function encodeChallenge({ seed, variant, score }: Challenge): string {
  return [seed.toString(36), score.toString(36), variant].filter(Boolean).join('-');
}

/** Read a code from a link, or null if it isn't one for this game. */
export function decodeChallenge(code: string, meta: Pick<GameMeta, 'challenge' | 'variants'>): Challenge | null {
  if (!meta.challenge) return null;
  const m = /^([0-9a-z]{1,7})-([0-9a-z]{1,6})(?:-([0-9a-z]+))?$/.exec(code);
  if (!m) return null;
  const seed = parseInt(m[1]!, 36);
  const score = parseInt(m[2]!, 36);
  const variant = m[3] ?? '';
  if (seed > 0xffffffff || score < 1 || score > MAX_SCORE) return null;
  if (meta.variants ? !meta.variants.choices.some((c) => c.id === variant) : variant) return null;
  return { seed, variant, score };
}

/** Whether a finished run can be sent as a challenge. */
export const canChallenge = (score: number): boolean => Number.isInteger(score) && score > 0 && score <= MAX_SCORE;

export const newSeed = (): number => crypto.getRandomValues(new Uint32Array(1))[0]!;
