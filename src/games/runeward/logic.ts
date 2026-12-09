/**
 * Runeward: a three-act deckbuilding climb. Pure rules, no DOM; the whole run
 * (including a fight in progress) is plain JSON so it saves after every play.
 */
import type { Difficulty } from '../shared/difficulty';

export const ACTS = 3;
export const FLOORS = 8;
export const LANES = 4;

export interface Fx { dmg?: number; hits?: number; blk?: number; draw?: number; en?: number; burn?: number; weak?: number; expo?: number; heal?: number; might?: number; fort?: number; pyre?: number; self?: number; aoe?: boolean; exhaust?: boolean }
export type CardType = 'atk' | 'skl' | 'pow';
export interface CardDef extends Fx { cost: number; type: CardType; rare: number }

export const CARDS: Record<string, CardDef> = {
  strike: { cost: 1, type: 'atk', rare: 0, dmg: 6 },
  guard: { cost: 1, type: 'skl', rare: 0, blk: 5 },
  ember: { cost: 1, type: 'atk', rare: 0, dmg: 4, burn: 2 },
  cleave: { cost: 1, type: 'atk', rare: 1, dmg: 7, aoe: true },
  twin: { cost: 1, type: 'atk', rare: 1, dmg: 4, hits: 2 },
  bash: { cost: 2, type: 'atk', rare: 1, dmg: 9, expo: 2 },
  jab: { cost: 0, type: 'atk', rare: 1, dmg: 4 },
  brace: { cost: 2, type: 'skl', rare: 1, blk: 12 },
  sidestep: { cost: 1, type: 'skl', rare: 1, blk: 6, draw: 1 },
  insight: { cost: 1, type: 'skl', rare: 2, draw: 3 },
  surge: { cost: 0, type: 'skl', rare: 2, en: 2, exhaust: true },
  hex: { cost: 1, type: 'skl', rare: 1, weak: 2, aoe: true },
  inferno: { cost: 2, type: 'atk', rare: 2, dmg: 6, burn: 3, aoe: true },
  kindle: { cost: 1, type: 'skl', rare: 1, burn: 6 },
  bulwark: { cost: 1, type: 'pow', rare: 2, fort: 4 },
  rage: { cost: 1, type: 'pow', rare: 2, might: 2 },
  flurry: { cost: 1, type: 'atk', rare: 2, dmg: 2, hits: 4 },
  smite: { cost: 2, type: 'atk', rare: 2, dmg: 16 },
  mend: { cost: 1, type: 'skl', rare: 2, heal: 7, exhaust: true },
  riposte: { cost: 1, type: 'atk', rare: 1, dmg: 5, blk: 5 },
  blight: { cost: 1, type: 'atk', rare: 1, dmg: 3, weak: 1, expo: 1 },
  reckless: { cost: 0, type: 'atk', rare: 1, dmg: 9, self: 3 },
  pyre: { cost: 2, type: 'pow', rare: 2, pyre: 2 },
  rally: { cost: 0, type: 'skl', rare: 1, blk: 3, draw: 1 },
};
export const POOL = Object.keys(CARDS).filter((k) => CARDS[k]!.rare > 0);

export type Relic = 'whetstone' | 'oak' | 'lantern' | 'satchel' | 'phoenix' | 'coal' | 'thorn' | 'crown' | 'idol' | 'hexstone';
export const RELICS: Relic[] = ['whetstone', 'oak', 'lantern', 'satchel', 'phoenix', 'coal', 'thorn', 'idol', 'hexstone'];

export type Move = { k: 'atk'; n: number; hits?: number } | { k: 'blk'; n: number } | { k: 'buff'; n: number } | { k: 'weak'; n: number } | { k: 'burn'; n: number };
interface FoeDef { hp: number; moves: Move[] }
export const FOES: Record<string, FoeDef> = {
  slime: { hp: 20, moves: [{ k: 'atk', n: 6 }, { k: 'atk', n: 4 }, { k: 'weak', n: 1 }] },
  raider: { hp: 24, moves: [{ k: 'atk', n: 8 }, { k: 'blk', n: 6 }, { k: 'atk', n: 6 }] },
  bats: { hp: 14, moves: [{ k: 'atk', n: 3, hits: 2 }] },
  cultist: { hp: 30, moves: [{ k: 'buff', n: 2 }, { k: 'atk', n: 5 }, { k: 'atk', n: 5 }] },
  knight: { hp: 42, moves: [{ k: 'atk', n: 12 }, { k: 'blk', n: 10 }, { k: 'atk', n: 7, hits: 2 }] },
  witch: { hp: 34, moves: [{ k: 'weak', n: 2 }, { k: 'atk', n: 9 }, { k: 'burn', n: 4 }] },
  golem: { hp: 58, moves: [{ k: 'blk', n: 12 }, { k: 'atk', n: 16 }] },
  wraith: { hp: 48, moves: [{ k: 'atk', n: 6, hits: 3 }, { k: 'weak', n: 2 }] },
  drake: { hp: 72, moves: [{ k: 'burn', n: 5 }, { k: 'atk', n: 18 }, { k: 'blk', n: 12 }] },
  sentinel: { hp: 64, moves: [{ k: 'blk', n: 16 }, { k: 'atk', n: 11 }, { k: 'buff', n: 3 }] },
  king: { hp: 100, moves: [{ k: 'atk', n: 10 }, { k: 'buff', n: 2 }, { k: 'atk', n: 5, hits: 3 }, { k: 'blk', n: 14 }] },
  hag: { hp: 160, moves: [{ k: 'weak', n: 2 }, { k: 'atk', n: 14 }, { k: 'burn', n: 6 }, { k: 'atk', n: 6, hits: 3 }] },
  titan: { hp: 230, moves: [{ k: 'blk', n: 20 }, { k: 'atk', n: 24 }, { k: 'buff', n: 3 }, { k: 'atk', n: 8, hits: 3 }, { k: 'burn', n: 6 }] },
};
const PACKS = [
  [['slime', 'slime'], ['raider'], ['bats', 'bats', 'bats'], ['cultist'], ['slime', 'bats']],
  [['knight'], ['witch', 'bats'], ['golem'], ['raider', 'witch'], ['cultist', 'cultist']],
  [['wraith', 'bats'], ['drake'], ['sentinel'], ['wraith', 'witch'], ['knight', 'knight']],
];
const ELITES = [['knight'], ['golem', 'witch'], ['drake', 'wraith']];
const BOSSES = ['king', 'hag', 'titan'];

export type NodeKind = 'fight' | 'elite' | 'rest' | 'shop' | 'chest' | 'event' | 'boss';
export interface MapNode { f: number; lane: number; kind: NodeKind; next: number[] }

export interface Card { id: string; up: boolean }
export interface Stat { burn: number; weak: number; expo: number; might: number; fort: number; pyre: number }
export interface Foe extends Stat { kind: string; hp: number; max: number; blk: number; step: number; elite: boolean; dead: boolean }
export interface Fight {
  foes: Foe[];
  draw: Card[];
  hand: Card[];
  disc: Card[];
  gone: Card[];
  en: number;
  blk: number;
  me: Stat;
  turn: number;
  reward: 'fight' | 'elite' | 'boss';
}

export interface Run {
  diff: Difficulty;
  act: number;
  hp: number;
  max: number;
  gold: number;
  deck: Card[];
  relics: Relic[];
  map: MapNode[];
  at: number;
  floor: number;
  fight: Fight | null;
  offer: { cards: string[]; gold: number; relic: Relic | null } | null;
  shop: { cards: string[]; relic: Relic | null; removed: boolean } | null;
  phase: 'map' | 'fight' | 'reward' | 'rest' | 'shop' | 'over' | 'won';
  kills: number;
  /** What the last mystery node did. */
  note: string;
  seed: number;
}

export function rand(s: { seed: number }): number {
  s.seed = (s.seed + 0x6d2b79f5) >>> 0;
  let t = s.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = <T>(s: { seed: number }, a: readonly T[]) => a[Math.floor(rand(s) * a.length)]!;
function shuffle<T>(s: { seed: number }, a: T[]): T[] {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand(s) * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

/** A card's numbers after any upgrade. */
export function fx(c: Card): CardDef {
  const d = CARDS[c.id]!;
  if (!c.up) return d;
  const o: CardDef = { ...d };
  let any = false;
  for (const k of ['dmg', 'blk', 'burn', 'heal', 'might', 'fort', 'pyre', 'weak', 'expo'] as const) {
    if (o[k]) {
      o[k] = k === 'weak' || k === 'expo' ? o[k]! + 1 : Math.ceil(o[k]! * 1.35);
      any = true;
    }
  }
  if (!any) {
    if (o.draw) o.draw++;
    if (o.en) o.en++;
  }
  return o;
}

export function makeMap(r: { seed: number }): MapNode[] {
  const nodes: MapNode[] = [];
  const idx = new Map<string, number>();
  const node = (f: number, lane: number) => {
    const k = `${f},${lane}`;
    if (!idx.has(k)) {
      idx.set(k, nodes.length);
      let kind: NodeKind = 'fight';
      const x = rand(r);
      if (f === FLOORS - 2) kind = 'rest';
      else if (f === FLOORS - 1) kind = 'boss';
      else if (f >= 2) kind = x < 0.13 ? 'elite' : x < 0.27 ? 'rest' : x < 0.39 ? 'shop' : x < 0.5 ? 'event' : x < 0.56 ? 'chest' : 'fight';
      else if (f === 1 && x < 0.25) kind = 'event';
      nodes.push({ f, lane: f === FLOORS - 1 ? 1.5 : lane, kind, next: [] });
    }
    return idx.get(k)!;
  };
  for (let p = 0; p < 3; p++) {
    let lane = p === 0 ? 0 : p === 1 ? LANES - 1 : Math.floor(rand(r) * LANES);
    let prev = node(0, lane);
    for (let f = 1; f < FLOORS; f++) {
      if (f < FLOORS - 1) lane = Math.max(0, Math.min(LANES - 1, lane + Math.floor(rand(r) * 3) - 1));
      const n = f === FLOORS - 1 ? node(f, 0) : node(f, lane);
      if (!nodes[prev]!.next.includes(n)) nodes[prev]!.next.push(n);
      prev = n;
    }
  }
  return nodes;
}

const START = ['strike', 'strike', 'strike', 'strike', 'strike', 'guard', 'guard', 'guard', 'guard', 'ember'];

export function createRun(seed: number, diff: Difficulty = 'normal'): Run {
  const r: Run = {
    diff,
    act: 0,
    hp: 80,
    max: 80,
    gold: 99,
    deck: START.map((id) => ({ id, up: false })),
    relics: [],
    map: [],
    at: -1,
    floor: -1,
    fight: null,
    offer: null,
    shop: null,
    phase: 'map',
    kills: 0,
    note: '',
    seed: seed >>> 0,
  };
  r.map = makeMap(r);
  return r;
}

export const score = (r: Run) => r.act * 600 + Math.max(0, r.floor) * 60 + r.kills * 20 + r.gold + (r.phase === 'won' ? 5000 + r.hp * 30 : 0);

/** Nodes you may step to next. */
export const choices = (r: Run) => (r.at < 0 ? r.map.map((n, i) => (n.f === 0 ? i : -1)).filter((i) => i >= 0) : r.map[r.at]!.next);

const DIFF = { easy: 0.78, normal: 0.88, hard: 1.02 } as const;
const fresh = (): Stat => ({ burn: 0, weak: 0, expo: 0, might: 0, fort: 0, pyre: 0 });

export function enter(r: Run, i: number): boolean {
  if (r.phase !== 'map' || !choices(r).includes(i)) return false;
  r.at = i;
  r.floor = r.map[i]!.f;
  const n = r.map[i]!;
  if (n.kind === 'fight' || n.kind === 'elite' || n.kind === 'boss') {
    const kinds = n.kind === 'boss' ? [BOSSES[r.act]!] : n.kind === 'elite' ? ELITES[r.act]! : pick(r, PACKS[r.act]!);
    startFight(r, kinds, n.kind);
  } else if (n.kind === 'rest') r.phase = 'rest';
  else if (n.kind === 'shop') {
    r.shop = { cards: [0, 1, 2].map(() => pick(r, POOL)), relic: unowned(r), removed: false };
    r.phase = 'shop';
  } else if (n.kind === 'chest') {
    r.offer = { cards: [], gold: 25 + Math.floor(rand(r) * 30), relic: unowned(r) };
    r.phase = 'reward';
  } else r.note = mystery(r);
  return true;
}

/** What a mystery node did: decided when you step on it. */
export function mystery(r: Run): 'gold' | 'heal' | 'upgrade' | 'relic' | 'hurt' {
  const x = rand(r);
  if (x < 0.25) {
    r.gold += 60;
    return 'gold';
  }
  if (x < 0.45) {
    r.hp = Math.min(r.max, r.hp + 15);
    return 'heal';
  }
  if (x < 0.7) {
    const c = r.deck.filter((d) => !d.up);
    if (c.length) pick(r, c).up = true;
    return 'upgrade';
  }
  const rel = unowned(r);
  if (rel) {
    r.relics.push(rel);
    r.hp = Math.max(1, r.hp - 8);
    return 'relic';
  }
  r.hp = Math.max(1, r.hp - 6);
  return 'hurt';
}

const unowned = (r: Run): Relic | null => {
  const left = RELICS.filter((x) => !r.relics.includes(x));
  return left.length ? pick(r, left) : null;
};

export function startFight(r: Run, kinds: string[], reward: Fight['reward']): Fight {
  const k = DIFF[r.diff] * (1 + r.act * 0.06);
  const foes = kinds.map((kind, j) => {
    const d = FOES[kind]!;
    const hp = Math.round(d.hp * k * (reward === 'elite' ? 1.5 : 1) * (0.92 + rand(r) * 0.16));
    return { ...fresh(), kind, hp, max: hp, blk: 0, step: reward === 'boss' ? 0 : (j + Math.floor(rand(r) * 3)) % d.moves.length, elite: reward === 'elite', dead: false, weak: r.relics.includes('hexstone') ? 1 : 0 };
  });
  const f: Fight = { foes, draw: shuffle(r, r.deck.map((c) => ({ ...c }))), hand: [], disc: [], gone: [], en: 3, blk: 0, me: fresh(), turn: 0, reward };
  if (r.relics.includes('whetstone')) f.me.might = 1;
  if (r.relics.includes('oak')) f.blk = 8;
  r.fight = f;
  r.phase = 'fight';
  beginTurn(r, f);
  return f;
}

function drawCards(r: Run, f: Fight, n: number): void {
  for (let i = 0; i < n && f.hand.length < 10; i++) {
    if (!f.draw.length) {
      if (!f.disc.length) return;
      f.draw = shuffle(r, f.disc);
      f.disc = [];
    }
    f.hand.push(f.draw.pop()!);
  }
}

function beginTurn(r: Run, f: Fight): void {
  f.turn++;
  if (f.turn > 1) f.blk = 0;
  f.blk += f.me.fort;
  if (f.me.burn > 0) {
    r.hp = Math.max(0, r.hp - f.me.burn);
    f.me.burn--;
  }
  for (const e of f.foes) if (f.me.pyre && e.hp > 0) e.burn += f.me.pyre;
  f.en = 3 + (r.relics.includes('crown') ? 1 : 0) + (f.turn === 1 && r.relics.includes('lantern') ? 1 : 0);
  drawCards(r, f, 5 + (f.turn === 1 && r.relics.includes('satchel') ? 2 : 0));
  if (r.hp <= 0) r.phase = 'over';
}

/** The move a foe will make next, shown as its intent. */
export const intent = (e: Foe): Move => FOES[e.kind]!.moves[e.step % FOES[e.kind]!.moves.length]!;

export function hitFor(base: number, from: Stat, to: Stat): number {
  let d = base + from.might;
  if (from.weak > 0) d *= 0.75;
  if (to.expo > 0) d *= 1.5;
  return Math.max(0, Math.floor(d));
}

function hurtFoe(e: Foe, n: number): void {
  const b = Math.min(e.blk, n);
  e.blk -= b;
  e.hp = Math.max(0, e.hp - (n - b));
}

export const needsTarget = (c: Card) => {
  const d = CARDS[c.id]!;
  return !d.aoe && !!(d.dmg || d.burn || d.weak || d.expo);
};

/** Play the card at hand index i on foe t. Returns false if it cannot be played. */
export function play(r: Run, i: number, t = 0): boolean {
  const f = r.fight;
  if (!f || r.phase !== 'fight') return false;
  const c = f.hand[i];
  if (!c) return false;
  const d = fx(c);
  const live = f.foes.filter((e) => e.hp > 0);
  const tgt = f.foes[t]?.hp ? f.foes[t]! : live[0];
  if (d.cost > f.en || !tgt) return false;
  f.en -= d.cost;
  f.hand.splice(i, 1);
  const targets = d.aoe ? live : [tgt];
  const coal = r.relics.includes('coal') ? 1 : 0;
  for (const e of targets) {
    if (d.dmg) for (let h = 0; h < (d.hits ?? 1); h++) if (e.hp > 0) hurtFoe(e, hitFor(d.dmg, f.me, e));
    if (d.burn && e.hp > 0) e.burn += d.burn + coal;
    if (d.weak) e.weak += d.weak;
    if (d.expo) e.expo += d.expo;
  }
  if (d.blk) f.blk += d.blk;
  if (d.heal) r.hp = Math.min(r.max, r.hp + d.heal);
  if (d.self) r.hp = Math.max(1, r.hp - d.self);
  if (d.might) f.me.might += d.might;
  if (d.fort) f.me.fort += d.fort;
  if (d.pyre) f.me.pyre += d.pyre;
  if (d.en) f.en += d.en;
  if (d.draw) drawCards(r, f, d.draw);
  (d.exhaust || d.type === 'pow' ? f.gone : f.disc).push(c);
  checkWin(r);
  return true;
}

function checkWin(r: Run): void {
  const f = r.fight!;
  for (const e of f.foes) if (e.hp <= 0 && !e.dead) {
    r.kills++;
    e.dead = true;
  }
  if (f.foes.some((e) => e.hp > 0)) return;
  if (r.relics.includes('phoenix')) r.hp = Math.min(r.max, r.hp + 6);
  const idol = r.relics.includes('idol') ? 1.25 : 1;
  if (f.reward === 'boss') {
    r.fight = null;
    if (r.act >= ACTS - 1) {
      r.phase = 'won';
      return;
    }
    r.act++;
    r.map = makeMap(r);
    r.at = -1;
    r.floor = -1;
    r.hp = Math.min(r.max, r.hp + Math.ceil((r.max - r.hp) * 0.6));
    r.offer = { cards: rewardCards(r, 2), gold: Math.round(90 * idol), relic: r.relics.includes('crown') ? unowned(r) : 'crown' };
  } else {
    r.fight = null;
    r.offer = { cards: rewardCards(r, f.reward === 'elite' ? 2 : 1), gold: Math.round((f.reward === 'elite' ? 35 : 14) * idol + rand(r) * 8), relic: f.reward === 'elite' ? unowned(r) : null };
  }
  r.phase = 'reward';
}

function rewardCards(r: Run, minRare: number): string[] {
  const out: string[] = [];
  while (out.length < 3) {
    const id = pick(r, POOL);
    if (out.includes(id)) continue;
    if (CARDS[id]!.rare < minRare && rand(r) < 0.35) continue;
    out.push(id);
  }
  return out;
}

/** End your turn: foes act, then a new turn begins. */
export function endTurn(r: Run): void {
  const f = r.fight;
  if (!f || r.phase !== 'fight') return;
  f.disc.push(...f.hand);
  f.hand = [];
  f.me.weak = Math.max(0, f.me.weak - 1);
  f.me.expo = Math.max(0, f.me.expo - 1);
  for (const e of f.foes) {
    if (e.hp <= 0) continue;
    e.blk = 0;
    if (e.burn > 0) {
      hurtFoe(e, e.burn);
      e.burn--;
      if (e.hp <= 0) continue;
    }
    const m = intent(e);
    const boost = e.elite ? 1.25 : 1;
    if (m.k === 'atk') {
      for (let h = 0; h < (m.hits ?? 1); h++) {
        let dmg = hitFor(Math.round(m.n * boost * DIFF[r.diff] * (1 + r.act * 0.04)), e, f.me);
        const b = Math.min(f.blk, dmg);
        f.blk -= b;
        dmg -= b;
        r.hp = Math.max(0, r.hp - dmg);
        if (r.relics.includes('thorn')) hurtFoe(e, 3);
      }
    } else if (m.k === 'blk') e.blk += Math.round(m.n * boost);
    else if (m.k === 'buff') e.might += m.n;
    else if (m.k === 'weak') f.me.weak += m.n;
    else f.me.burn += m.n;
    e.step++;
    e.weak = Math.max(0, e.weak - 1);
    e.expo = Math.max(0, e.expo - 1);
  }
  if (r.hp <= 0) {
    r.phase = 'over';
    return;
  }
  checkWin(r);
  if (r.phase === 'fight') beginTurn(r, f);
}

// ---------- between fights ----------

export function takeCard(r: Run, id: string | null): void {
  if (!r.offer) return;
  if (id && r.offer.cards.includes(id)) r.deck.push({ id, up: false });
  r.gold += r.offer.gold;
  if (r.offer.relic) r.relics.push(r.offer.relic);
  r.offer = null;
  r.phase = 'map';
}

export function rest(r: Run, upgrade: number): void {
  if (r.phase !== 'rest') return;
  if (upgrade >= 0 && r.deck[upgrade] && !r.deck[upgrade]!.up) r.deck[upgrade]!.up = true;
  else r.hp = Math.min(r.max, r.hp + Math.ceil(r.max * 0.3));
  r.phase = 'map';
}

export const cardPrice = (id: string) => 40 + CARDS[id]!.rare * 25;
export const RELIC_PRICE = 150;
export const REMOVE_PRICE = 75;

export function buy(r: Run, what: number | 'relic' | 'leave'): boolean {
  const sh = r.shop;
  if (!sh || r.phase !== 'shop') return false;
  if (what === 'leave') {
    r.shop = null;
    r.phase = 'map';
    return true;
  }
  if (what === 'relic') {
    if (!sh.relic || r.gold < RELIC_PRICE) return false;
    r.gold -= RELIC_PRICE;
    r.relics.push(sh.relic);
    sh.relic = null;
    return true;
  }
  const id = sh.cards[what];
  if (!id || r.gold < cardPrice(id)) return false;
  r.gold -= cardPrice(id);
  r.deck.push({ id, up: false });
  sh.cards.splice(what, 1);
  return true;
}

export function removeCard(r: Run, i: number): boolean {
  const sh = r.shop;
  if (!sh || sh.removed || r.gold < REMOVE_PRICE || !r.deck[i] || r.deck.length <= 5) return false;
  r.gold -= REMOVE_PRICE;
  r.deck.splice(i, 1);
  sh.removed = true;
  return true;
}
