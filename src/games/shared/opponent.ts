import type { Difficulty } from './difficulty';

/** Read the board games' opponent picker ('easy' | 'normal' | 'hard' | '2p'). */
export function toOpponent(variant: string | undefined): { vsCpu: boolean; level: Difficulty } {
  if (variant === '2p') return { vsCpu: false, level: 'normal' };
  return { vsCpu: true, level: variant === 'easy' || variant === 'hard' ? variant : 'normal' };
}
