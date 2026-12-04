/**
 * Clock Wise: read an analogue clock.
 *
 * - Ten questions a round. Each shows a clock; pick the matching time from four.
 * - Later questions ask what time it will be after some minutes (elapsed time).
 * - Wrong options are the classic slips: the hour hand read as the next hour,
 *   the minutes mirrored (quarter past / quarter to), the long hand's number
 *   read as minutes, the hands swapped.
 * - Every answer is explained: what each hand shows, and the time in words.
 */
import type { Difficulty } from '../shared/difficulty';

export const QUESTIONS = 10;

/** A time on a 12-hour clock face: hour 1–12, minute 0–59. */
export interface Time {
  h: number;
  m: number;
}

export type ClockTopic = 'oclock' | 'half' | 'quarter' | 'five' | 'minute' | 'elapsed';

export interface ClockQuestion {
  topic: ClockTopic;
  /** The time on the clock. */
  shown: Time;
  /** Minutes to add (elapsed questions), else 0. */
  add: number;
  options: Time[];
  answer: number;
}

const int = (rng: () => number, lo: number, hi: number) => lo + Math.floor(rng() * (hi - lo + 1));
const pick = <T>(arr: readonly T[], rng: () => number): T => arr[Math.floor(rng() * arr.length)]!;

export const digital = (t: Time) => `${t.h}:${String(t.m).padStart(2, '0')}`;
export const same = (a: Time, b: Time) => a.h === b.h && a.m === b.m;

/** Add minutes, wrapping round the clock face. */
export function addMinutes(t: Time, n: number): Time {
  const total = (((t.h % 12) * 60 + t.m + n) % 720 + 720) % 720;
  const h = Math.floor(total / 60);
  return { h: h === 0 ? 12 : h, m: total % 60 };
}

/** Which kinds of question come up, by difficulty and question number (0-based). */
export function topicsFor(diff: Difficulty, n: number): ClockTopic[] {
  if (diff === 'easy') return n < 4 ? ['oclock', 'half'] : ['oclock', 'half', 'quarter'];
  if (diff === 'normal') return n < 7 ? ['half', 'quarter', 'five'] : ['quarter', 'five', 'elapsed'];
  return n < 4 ? ['five', 'minute'] : ['five', 'minute', 'elapsed'];
}

function timeFor(topic: ClockTopic, rng: () => number): Time {
  const h = int(rng, 1, 12);
  switch (topic) {
    case 'oclock':
      return { h, m: 0 };
    case 'half':
      return { h, m: 30 };
    case 'quarter':
      return { h, m: pick([15, 45], rng) };
    case 'minute': {
      let m = int(rng, 1, 59);
      if (m % 5 === 0) m += 1 + int(rng, 0, 3);
      return { h, m };
    }
    default:
      return { h, m: 5 * pick([1, 2, 4, 5, 7, 8, 10, 11], rng) };
  }
}

/** Plausible wrong readings of a clock showing `t`. */
function readingSlips(t: Time): Time[] {
  const out: Time[] = [addMinutes(t, 60), addMinutes(t, -60), { h: t.h, m: (60 - t.m) % 60 }];
  if (t.m % 5 === 0 && t.m > 0) {
    out.push({ h: t.h, m: t.m / 5 }); // the long hand's number read as minutes
    out.push({ h: t.m / 5, m: (t.h * 5) % 60 }); // hands swapped
  }
  out.push(addMinutes(t, 5), addMinutes(t, -5), addMinutes(t, 30));
  return out;
}

/** Plausible wrong answers to "what time after `add` minutes". */
function elapsedSlips(start: Time, add: number, ans: Time): Time[] {
  return [
    { h: start.h, m: ans.m }, // forgot to move the hour on
    addMinutes(ans, 60),
    addMinutes(ans, -10),
    addMinutes(ans, 10),
    addMinutes(start, add - 5),
  ];
}

export function makeQuestion(rng: () => number, diff: Difficulty, n: number): ClockQuestion {
  const topic = pick(topicsFor(diff, n), rng);
  let shown: Time;
  let add = 0;
  let ans: Time;
  let slips: Time[];
  if (topic === 'elapsed') {
    shown = timeFor(diff === 'hard' ? 'minute' : 'five', rng);
    if (diff === 'hard') shown = { h: shown.h, m: shown.m - (shown.m % 5) };
    add = diff === 'hard' ? 5 * int(rng, 3, 19) : 5 * int(rng, 2, 9);
    ans = addMinutes(shown, add);
    slips = elapsedSlips(shown, add, ans);
  } else {
    shown = timeFor(topic, rng);
    ans = shown;
    slips = readingSlips(shown);
  }
  const wrong: Time[] = [];
  for (const s of slips) {
    if (s.h >= 1 && s.h <= 12 && s.m >= 0 && s.m < 60 && !same(s, ans) && !wrong.some((w) => same(w, s))) wrong.push(s);
  }
  // Prefer the classic slips (listed first), with a little variety.
  const chosen = wrong.slice(0, 2);
  const rest = wrong.slice(2);
  while (chosen.length < 3 && rest.length) chosen.push(rest.splice(Math.floor(rng() * rest.length), 1)[0]!);
  while (chosen.length < 3) chosen.push(addMinutes(ans, 15 * (chosen.length + 1)));
  const options = [ans, ...chosen];
  for (let k = options.length - 1; k > 0; k--) {
    const j = Math.floor(rng() * (k + 1));
    [options[k], options[j]] = [options[j]!, options[k]!];
  }
  return { topic, shown, add, options, answer: options.findIndex((o) => same(o, ans)) };
}

export const pointsFor = (streak: number) => 10 + Math.min(streak, 5) * 2;

/** Hand angles in radians, clockwise from 12. */
export function handAngles(t: Time): { hour: number; minute: number } {
  return { hour: (((t.h % 12) + t.m / 60) / 12) * Math.PI * 2, minute: (t.m / 60) * Math.PI * 2 };
}
