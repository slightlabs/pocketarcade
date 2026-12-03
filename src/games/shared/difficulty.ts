/** Shared difficulty levels for games that offer Easy / Normal / Hard. */
export type Difficulty = 'easy' | 'normal' | 'hard';

/** Parse a variant id from the host; anything unknown means 'normal'. */
export function toDifficulty(variant: string | undefined): Difficulty {
  return variant === 'easy' || variant === 'hard' ? variant : 'normal';
}
