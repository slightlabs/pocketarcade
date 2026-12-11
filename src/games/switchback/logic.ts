import { shuffle } from '../shared/iq/rules';

/** Switchback: sort wagons by a rule you must work out, and that changes unannounced. */
export interface Band {
  /** Features that can be the rule: colour, cargo, number, flag. */
  features: number;
  tracks: number;
  /** How many rules there are in turn. */
  blocks: number;
  /** Right answers in a row before the rule changes: at least, and at most. */
  streak: [number, number];
}
export function bandFor(level: number): Band {
  const features = level < 6 ? 2 : level < 17 ? 3 : 4;
  return { features, tracks: Math.max(3, features), blocks: Math.min(7, 3 + Math.floor((level % 12) / 4) + Math.floor(level / 12)), streak: level < 10 ? [4, 4] : level < 20 ? [3, 5] : [2, 5] };
}

export interface Sorter {
  b: Band;
  /** Each wagon's features, as the track they match. */
  wagon: number[];
  rule: number;
  block: number;
  row: number;
  need: number;
  wrong: number;
  right: number;
}
/** A wagon whose features each point to a different track, so every answer teaches something. */
const wagonFor = (rng: () => number, b: Band) => shuffle(rng, Array.from({ length: b.tracks }, (_, i) => i)).slice(0, b.features);
const needFor = (rng: () => number, b: Band) => b.streak[0] + Math.floor(rng() * (b.streak[1] - b.streak[0] + 1));

export function start(rng: () => number, level: number): Sorter {
  const b = bandFor(level);
  return { b, wagon: wagonFor(rng, b), rule: Math.floor(rng() * b.features), block: 0, row: 0, need: needFor(rng, b), wrong: 0, right: 0 };
}
/** Send the wagon down a track. */
export function send(rng: () => number, s: Sorter, track: number): { s: Sorter; ok: boolean } {
  const ok = s.wagon[s.rule] === track;
  const next = { ...s, wagon: wagonFor(rng, s.b), right: s.right + (ok ? 1 : 0), wrong: s.wrong + (ok ? 0 : 1), row: ok ? s.row + 1 : 0 };
  if (next.row >= s.need) {
    next.block++;
    next.row = 0;
    next.need = needFor(rng, s.b);
    const others = Array.from({ length: s.b.features }, (_, i) => i).filter((r) => r !== s.rule);
    next.rule = others[Math.floor(rng() * others.length)]!;
  }
  return { s: next, ok };
}
export const over = (s: Sorter) => s.block >= s.b.blocks;

/** Mistakes nobody could be sure to avoid: trying out each other rule in every block. */
export const fair = (b: Band) => b.blocks * (b.features - 1);
export function starsFor(wrong: number, b: Band): number {
  const f = fair(b);
  return wrong <= f ? 3 : wrong <= f * 1.5 + 1 ? 2 : wrong <= f * 2.2 + 2 ? 1 : 0;
}
/** Too many mistakes to go on. */
export const lost = (s: Sorter) => starsFor(s.wrong, s.b) === 0;
