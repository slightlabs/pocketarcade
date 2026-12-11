import { shuffle } from '../shared/iq/rules';

/**
 * Sixfold: twelve puzzles, two for each of six thinking skills. The first puzzle of a skill is
 * middling; the second is set by how the first went, so strong players meet harder ones.
 */
export const SKILLS = ['reason', 'deduce', 'space', 'memory', 'plan', 'number'] as const;
export type Skill = (typeof SKILLS)[number];

export const FIRST_LEVEL = 6;
/** The second puzzle's level, by stars on the first. */
export const secondLevel = (stars: number) => [1, 6, 13, 20][stars] ?? 6;
/** Harder puzzles are worth more. */
export const worth = (level: number, stars: number) => (stars / 3) * (10 + level);

export interface Step {
  skill: number;
  /** 0 for the first puzzle of a skill, 1 for the second. */
  round: number;
  /** Which of the skill's games, as a number to take modulo how many there are. */
  game: number;
}
export function planRun(rng: () => number, rounds: number): Step[] {
  const game = SKILLS.map(() => Math.floor(rng() * 1000));
  const out: Step[] = [];
  for (let round = 0; round < rounds; round++) for (const skill of shuffle(rng, SKILLS.map((_, i) => i))) out.push({ skill, round, game: game[skill]! + round });
  return out;
}
/** The level of a step, given the stars won so far (in step order). */
export function levelOf(steps: Step[], stars: number[], i: number): number {
  const s = steps[i]!;
  if (s.round === 0) return FIRST_LEVEL;
  return secondLevel(stars[steps.findIndex((q) => q.skill === s.skill)] ?? 0);
}
/** Each skill's score out of 100; null for a skill not finished. */
export function profile(steps: Step[], stars: number[]): (number | null)[] {
  return SKILLS.map((_, skill) => {
    let got = 0;
    let most = 0;
    let all = true;
    steps.forEach((s, i) => {
      if (s.skill !== skill) return;
      if (stars[i] === undefined) all = false;
      else {
        got += worth(levelOf(steps, stars, i), stars[i]!);
        most += worth(s.round === 0 ? FIRST_LEVEL : secondLevel(3), 3);
      }
    });
    return all ? Math.round((100 * got) / most) : null;
  });
}
export const overall = (p: (number | null)[]) => Math.round(p.reduce<number>((a, b) => a + (b ?? 0), 0) / SKILLS.length);
export const weakest = (p: (number | null)[]) => p.reduce<number>((w, v, i) => ((v ?? 0) < (p[w] ?? 0) ? i : w), 0);
