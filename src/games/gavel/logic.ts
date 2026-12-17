import { createRng } from '../shared/math';

/** An auction house: build sets, read your rivals, and don't pay more than a lot is worth to you. */
export type Style = 'calm' | 'keen' | 'spoiler' | 'fan';
export interface Level {
  lots: number;
  money: number;
  rivals: Style[];
  /** How close rivals come to the true worth of a lot: higher bids nearer the edge. */
  nerve: number;
  /** Share of lots sold by one sealed bid each. */
  sealed: number;
  kinds: number;
}
export const LEVELS: Level[] = [
  { lots: 8, money: 60, rivals: ['calm'], nerve: 0.6, sealed: 0, kinds: 3 },
  { lots: 9, money: 60, rivals: ['calm', 'calm'], nerve: 0.62, sealed: 0, kinds: 3 },
  { lots: 10, money: 60, rivals: ['calm', 'keen'], nerve: 0.62, sealed: 0, kinds: 4 },
  { lots: 10, money: 60, rivals: ['calm', 'fan'], nerve: 0.72, sealed: 0.3, kinds: 4 },
  { lots: 12, money: 70, rivals: ['calm', 'keen', 'fan'], nerve: 0.66, sealed: 0.2, kinds: 4 },
  { lots: 12, money: 70, rivals: ['keen', 'spoiler'], nerve: 0.62, sealed: 0.2, kinds: 4 },
  { lots: 12, money: 60, rivals: ['calm', 'keen', 'spoiler'], nerve: 0.7, sealed: 0.5, kinds: 4 },
  { lots: 14, money: 70, rivals: ['keen', 'fan', 'spoiler'], nerve: 0.66, sealed: 0.3, kinds: 5 },
  { lots: 14, money: 50, rivals: ['calm', 'fan', 'fan'], nerve: 0.74, sealed: 0.3, kinds: 5 },
  { lots: 15, money: 70, rivals: ['keen', 'keen', 'spoiler'], nerve: 0.78, sealed: 1, kinds: 5 },
  { lots: 16, money: 70, rivals: ['keen', 'fan', 'spoiler'], nerve: 0.69, sealed: 0.4, kinds: 5 },
  { lots: 18, money: 80, rivals: ['keen', 'spoiler', 'fan'], nerve: 0.68, sealed: 0.4, kinds: 5 },
];
/** What a set of 0, 1, 2… of one kind is worth. */
export const WORTH = [0, 6, 15, 28, 45, 64, 84, 105, 126];
export const STEP = 2;
export interface Lot {
  kind: number;
  /** Extra worth to anyone, from fine work. */
  fine: number;
  sealed: boolean;
}
export interface Player {
  money: number;
  have: number[];
  fine: number;
  style: Style | 'you';
  /** A fan's favourite kind. */
  love: number;
  /** Most it will pay for the lot on the block. */
  cap: number;
  out: boolean;
}
export interface State {
  lots: Lot[];
  at: number;
  players: Player[];
  bid: number;
  /** Who holds the highest bid, or -1. */
  top: number;
  turn: number;
  /** After a sale: who won and for how much, waiting to go on. */
  sold: { who: number; price: number; bids: number[] | null } | null;
  over: boolean;
  lv: Level;
  rng: () => number;
}
export function create(level: number, seed: number): State {
  const lv = LEVELS[level]!;
  const rng = createRng(seed * 509 + level);
  // Every kind turns up about as often, in a mixed order.
  const bag = Array.from({ length: lv.lots }, (_, i) => i % lv.kinds).sort(() => rng() - 0.5);
  const lots = bag.map((kind) => ({ kind, fine: rng() < 0.3 ? 4 + Math.floor(rng() * 3) * 2 : 0, sealed: rng() < lv.sealed }));
  const person = (style: Player['style'], i: number): Player => ({ money: lv.money, have: Array<number>(lv.kinds).fill(0), fine: 0, style, love: (i * 2 + Math.floor(rng() * lv.kinds)) % lv.kinds, cap: 0, out: false });
  const s: State = { lots, at: 0, players: [person('you', 0), ...lv.rivals.map((r, i) => person(r, i + 1))], bid: 0, top: -1, turn: 0, sold: null, over: false, lv, rng };
  openLot(s);
  return s;
}
export const total = (p: Player) => p.money + p.fine + p.have.reduce((a, n) => a + WORTH[Math.min(n, WORTH.length - 1)]!, 0);
/** What the lot on the block adds to a player's collection today. */
export const gain = (s: State, i: number, lot = s.lots[s.at]!) => {
  const n = s.players[i]!.have[lot.kind]!;
  return WORTH[n + 1]! - WORTH[n]! + lot.fine;
};
/** Today's gain plus a share of what later lots of the kind could add. */
export function hopes(s: State, i: number): number {
  const lot = s.lots[s.at]!;
  const later = s.lots.slice(s.at + 1).filter((l) => l.kind === lot.kind).length;
  const n = s.players[i]!.have[lot.kind]!;
  const bigger = later ? WORTH[Math.min(8, n + 2)]! - 2 * WORTH[n + 1]! + WORTH[n]! : 0;
  return gain(s, i) + bigger * Math.min(0.5, later * 0.18);
}
function limit(s: State, i: number): number {
  const p = s.players[i]!;
  const lot = s.lots[s.at]!;
  const left = s.lots.length - s.at;
  let v = hopes(s, i) * s.lv.nerve * (0.85 + s.rng() * 0.25);
  if (p.style === 'keen') v *= 1.15;
  if (p.style === 'fan') v *= p.love === lot.kind ? 1.4 : 0.75;
  // A spoiler pushes up whatever the leader is collecting.
  if (p.style === 'spoiler') v = Math.max(v, gain(s, 0) * 0.75 * (s.players[0]!.have[lot.kind] ? 1 : 0.5));
  // Keep something back for later, less so near the end.
  return Math.floor(Math.min(p.money * Math.min(1, 0.35 + 2.2 / left), v));
}
function openLot(s: State): void {
  s.bid = 0;
  s.top = -1;
  s.sold = null;
  s.turn = s.at % s.players.length;
  s.players.forEach((p, i) => {
    p.out = p.money < STEP;
    p.cap = i ? limit(s, i) : 0;
  });
  if (!s.lots[s.at]!.sealed) settle(s);
}
export const asking = (s: State) => s.bid + STEP;
/** Pass over those who are out, and sell when nobody is left to answer. */
function settle(s: State): void {
  const inn = s.players.flatMap((p, i) => (!p.out && i !== s.top ? [i] : []));
  if (!inn.length) return sell(s, s.top, s.bid, null);
  while (s.players[s.turn]!.out || s.turn === s.top) s.turn = (s.turn + 1) % s.players.length;
}
function sell(s: State, who: number, price: number, bids: number[] | null): void {
  s.sold = { who, price, bids };
  if (who < 0) return;
  const p = s.players[who]!;
  const lot = s.lots[s.at]!;
  p.money -= price;
  p.have[lot.kind]!++;
  p.fine += lot.fine;
}
/** An open bid by whoever's turn it is; anything below the asking price is a pass. */
export function bid(s: State, amount: number): boolean {
  if (s.sold || s.over || s.lots[s.at]!.sealed) return false;
  const p = s.players[s.turn]!;
  if (amount >= asking(s)) {
    if (amount > p.money) return false;
    s.bid = amount;
    s.top = s.turn;
  } else p.out = true;
  s.turn = (s.turn + 1) % s.players.length;
  settle(s);
  return true;
}
/** A rival's answer: one step up, or sometimes a jump to scare others off. */
export function rival(s: State): void {
  const p = s.players[s.turn]!;
  const jump = p.style === 'keen' && s.rng() < 0.2 ? asking(s) + STEP * 2 : asking(s);
  bid(s, jump <= p.cap ? jump : asking(s) <= p.cap ? asking(s) : 0);
}
/** Everyone writes one bid; the highest wins and pays it. Ties go to the lower purse. */
export function seal(s: State, yours: number): boolean {
  if (s.sold || s.over || !s.lots[s.at]!.sealed || yours > s.players[0]!.money || yours < 0) return false;
  const bids = s.players.map((p, i) => (i ? Math.max(0, Math.floor(p.cap * (0.8 + s.rng() * 0.15))) : yours));
  const most = Math.max(...bids);
  const who = most < STEP ? -1 : bids.flatMap((b, i) => (b === most ? [i] : [])).sort((a, b) => s.players[a]!.money - s.players[b]!.money)[0]!;
  sell(s, who, who < 0 ? 0 : most, bids);
  return true;
}
export function next(s: State): void {
  if (!s.sold) return;
  if (++s.at >= s.lots.length) {
    s.at--;
    s.over = true;
  } else openLot(s);
}
export function result(s: State): { won: boolean; stars: number; lead: number } | null {
  if (!s.over) return null;
  const you = total(s.players[0]!);
  const best = Math.max(...s.players.slice(1).map(total));
  const lead = you - best;
  return { won: lead > 0, lead, stars: lead >= 25 ? 3 : lead >= 10 ? 2 : lead > 0 ? 1 : 0 };
}
