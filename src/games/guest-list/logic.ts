import { pick, shuffle } from '../shared/iq/rules';

/** Guest List: remember who is who, and what they asked for. */
export interface Look {
  skin: number;
  hair: number;
  style: number;
  extra: number;
  coat: number;
}
export interface Guest {
  look: Look;
  name: number;
  treat: number;
}
export const KINDS = { skin: 4, hair: 5, style: 6, extra: 5, coat: 6 };
export const NAMES = ['Alex', 'Sam', 'Kim', 'Robin', 'Noa', 'Luca', 'Ari', 'Max', 'Remy', 'Sol', 'Jules', 'Mika', 'Quinn', 'Toni', 'Cris', 'Dani', 'Paz', 'Val', 'Charlie', 'Gael', 'Nico', 'Sasha', 'Yuri', 'Bo'];
export const TREATS = ['🍕', '🍔', '🍣', '🌮', '🍩', '🍎', '🧁', '🍜', '🍉', '🥐', '🍦', '🧀'];

export interface Band {
  guests: number;
  /** Ask for the treat as well as the name. */
  treats: boolean;
  /** Everyone takes off their coat after the door. */
  swap: boolean;
  /** Seconds to meet each guest. */
  time: number;
}
export function bandFor(level: number): Band {
  const treats = level >= 5;
  return { guests: Math.min(10, level < 5 ? 3 + Math.floor(level / 2) : 3 + Math.floor((level - 3) / 4)), treats, swap: level >= 13, time: (treats ? 7 : 5) - Math.min(2.5, level * 0.06) };
}

/** How many things you could tell two people apart by, coats aside. */
export const differ = (a: Look, b: Look) => (['skin', 'hair', 'style', 'extra'] as const).filter((k) => a[k] !== b[k] && !(k === 'hair' && a.style === 4 && b.style === 4)).length;

export function makeGuests(rng: () => number, level: number): Guest[] {
  const b = bandFor(level);
  const looks: Look[] = [];
  const any = (n: number) => Math.floor(rng() * n);
  while (looks.length < b.guests) {
    const l = { skin: any(KINDS.skin), hair: any(KINDS.hair), style: any(KINDS.style), extra: any(KINDS.extra), coat: any(KINDS.coat) };
    if (looks.every((q) => differ(l, q) >= 2)) looks.push(l);
  }
  const names = shuffle(rng, NAMES.map((_, i) => i));
  const treats = shuffle(rng, TREATS.map((_, i) => i));
  return looks.map((look, i) => ({ look, name: names[i]!, treat: treats[i]! }));
}
/** The right answer with three wrong ones, other guests' answers first. */
export function choices(rng: () => number, right: number, others: number[], all: number): number[] {
  const wrong = shuffle(rng, others.filter((q) => q !== right)).slice(0, 3);
  while (wrong.length < 3) {
    const q = pick(rng, Array.from({ length: all }, (_, i) => i));
    if (q !== right && !wrong.includes(q)) wrong.push(q);
  }
  return shuffle(rng, [right, ...wrong]);
}
export function starsFor(missed: number, asked: number): number {
  if (!missed) return 3;
  return missed <= Math.max(1, asked * 0.15) ? 2 : missed <= Math.max(2, asked * 0.35) ? 1 : 0;
}
