/**
 * Lantern Noodles: run a night-market noodle stall. Cook, assemble and serve orders before patience runs out.
 * Pure rules and timing.
 */
import type { Difficulty } from '../shared/difficulty';

export const DAYS = 24;
export const DAY_LEN = 100;
export const SEATS = 4;
export const TRAY = 3;
export const BURN_AFTER = 6;

export type Broth = 'miso' | 'spicy' | 'clear';
export type Top = 'scallion' | 'egg' | 'pork' | 'tofu';
export type Side = 'tea' | 'dumpling';
export const BROTHS: Broth[] = ['miso', 'clear', 'spicy'];
export const TOPS: Top[] = ['scallion', 'egg', 'pork', 'tofu'];
export type Want = { k: 'bowl'; broth: Broth; tops: Top[] } | { k: Side };
export interface Bowl {
  noodles: boolean;
  broth: Broth | null;
  tops: Top[];
}
export interface Cook {
  state: 'idle' | 'cook' | 'done' | 'burnt';
  t: number;
}
export interface Customer {
  id: number;
  seat: number;
  animal: number;
  wants: Want[];
  got: boolean[];
  patience: number;
  max: number;
  leaving: number; // >0 while walking away
  happy: boolean;
}
export type Up = 'burner' | 'stove' | 'lantern' | 'bowl' | 'steamer' | 'tips';
export const UPS: Up[] = ['burner', 'stove', 'lantern', 'bowl', 'steamer', 'tips'];
export const UP_MAX: Record<Up, number> = { burner: 1, stove: 2, lantern: 2, bowl: 1, steamer: 1, tips: 2 };
export const UP_COST: Record<Up, number[]> = { burner: [150], stove: [120, 260], lantern: [100, 220], bowl: [180], steamer: [160], tips: [90, 200] };

export interface Stall {
  diff: Difficulty;
  seed: number;
  day: number;
  t: number;
  coins: number;
  earned: number; // today
  total: number;
  served: number;
  lost: number;
  burners: Cook[];
  steamers: Cook[];
  bowls: Bowl[];
  tray: Side[];
  sel: { k: 'bowl' | 'tray'; i: number } | null;
  customers: Customer[];
  nextArrive: number;
  nextId: number;
  ups: Record<Up, number>;
  phase: 'day' | 'summary' | 'shop' | 'done';
  passed: boolean;
  streak: number;
  /** Failed attempts at the current day: each one eases its goal a little. */
  fails: number;
}

export const rand = (s: { seed: number }) => {
  s.seed = (s.seed + 0x6d2b79f5) | 0;
  let t = s.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const DIFF: Record<Difficulty, { patience: number; goal: number; rate: number }> = {
  easy: { patience: 1.35, goal: 0.8, rate: 0.85 },
  normal: { patience: 1, goal: 1, rate: 1 },
  hard: { patience: 0.8, goal: 1.15, rate: 1.12 },
};

export const district = (day: number) => Math.min(2, Math.floor(day / 8));
export const goalFor = (s: Stall) => Math.round((70 + s.day * 9.5) * DIFF[s.diff].goal * (1 - 0.1 * Math.min(3, s.fails)));
export const cookTime = (s: Stall) => [3.4, 2.6, 1.9][s.ups.stove]!;
export const steamTime = () => 4;
/** What the menu has on a given day. */
export function menu(day: number) {
  return {
    broths: BROTHS.filter((b) => b === 'miso' || (b === 'clear' && day >= 2) || (b === 'spicy' && day >= 5)),
    tops: TOPS.filter((t) => (t === 'scallion' && day >= 1) || (t === 'egg' && day >= 3) || (t === 'pork' && day >= 6) || (t === 'tofu' && day >= 11)),
    tea: day >= 4,
    dumpling: day >= 8,
  };
}
export const priceOf = (w: Want) => (w.k === 'bowl' ? 8 + w.tops.length * 2 + (w.broth === 'spicy' ? 2 : 0) : w.k === 'tea' ? 3 : 6);

const emptyBowl = (): Bowl => ({ noodles: false, broth: null, tops: [] });
const idle = (): Cook => ({ state: 'idle', t: 0 });

function setupDay(s: Stall) {
  s.t = 0;
  s.earned = 0;
  s.served = 0;
  s.lost = 0;
  s.burners = Array.from({ length: 2 + s.ups.burner }, idle);
  s.steamers = Array.from({ length: menu(s.day).dumpling ? 1 + s.ups.steamer : 0 }, idle);
  s.bowls = Array.from({ length: 3 + s.ups.bowl }, emptyBowl);
  s.tray = [];
  s.sel = null;
  s.customers = [];
  s.nextArrive = 1.5;
  s.phase = 'day';
}

export function createStall(seed: number, diff: Difficulty): Stall {
  const s: Stall = {
    diff,
    seed,
    day: 0,
    t: 0,
    coins: 0,
    earned: 0,
    total: 0,
    served: 0,
    lost: 0,
    burners: [],
    steamers: [],
    bowls: [],
    tray: [],
    sel: null,
    customers: [],
    nextArrive: 0,
    nextId: 1,
    ups: { burner: 0, stove: 0, lantern: 0, bowl: 0, steamer: 0, tips: 0 },
    phase: 'day',
    passed: false,
    streak: 0,
    fails: 0,
  };
  setupDay(s);
  return s;
}

function makeWant(s: Stall): Want {
  const m = menu(s.day);
  const broth = m.broths[Math.floor(rand(s) * m.broths.length)]!;
  const maxTops = Math.min(m.tops.length, 1 + Math.floor(s.day / 6));
  const n = m.tops.length ? Math.floor(rand(s) * (maxTops + 1)) : 0;
  const pool = m.tops.slice();
  const tops: Top[] = [];
  for (let i = 0; i < n; i++) tops.push(pool.splice(Math.floor(rand(s) * pool.length), 1)[0]!);
  return { k: 'bowl', broth, tops: TOPS.filter((t) => tops.includes(t)) };
}

export function arrive(s: Stall) {
  const free = Array.from({ length: SEATS }, (_, i) => i).filter((i) => !s.customers.some((c) => c.seat === i));
  if (!free.length) return null;
  const seat = free[Math.floor(rand(s) * free.length)]!;
  const m = menu(s.day);
  const wants: Want[] = [];
  const r = rand(s);
  if (m.tea && r < 0.12) wants.push({ k: 'tea' });
  else if (m.dumpling && r < 0.24) wants.push({ k: 'dumpling' });
  else wants.push(makeWant(s));
  // Later on, many want a side with their bowl.
  if (wants[0]!.k === 'bowl') {
    if (m.tea && s.day >= 6 && rand(s) < 0.3) wants.push({ k: 'tea' });
    if (m.dumpling && s.day >= 9 && rand(s) < 0.3) wants.push({ k: 'dumpling' });
  }
  const base = Math.max(20, 34 - s.day * 0.5) + wants.length * 6;
  const max = base * DIFF[s.diff].patience * (1 + s.ups.lantern * 0.15);
  const c: Customer = { id: s.nextId++, seat, animal: Math.floor(rand(s) * 6), wants, got: wants.map(() => false), patience: max, max, leaving: 0, happy: false };
  s.customers.push(c);
  return c;
}

const selBowl = (s: Stall) => (s.sel?.k === 'bowl' ? s.bowls[s.sel.i] : undefined);
/** The bowl that ingredients go into: the selected one, or the first that can take it. */
function target(s: Stall, ok: (b: Bowl) => boolean) {
  const b = selBowl(s);
  if (b && ok(b)) return b;
  return s.bowls.find(ok);
}

export type Ev =
  | { t: 'noodles' | 'broth' | 'top' | 'side' | 'cook' | 'trash' | 'burnt' | 'ready' | 'select' | 'wrong'; i?: number }
  | { t: 'serve' | 'pay' | 'angry' | 'arrive'; seat: number; v?: number }
  | { t: 'end' };

export function tapBurner(s: Stall, i: number): Ev[] {
  const b = s.burners[i];
  if (!b || s.phase !== 'day') return [];
  if (b.state === 'idle') {
    b.state = 'cook';
    b.t = cookTime(s);
    return [{ t: 'cook', i }];
  }
  if (b.state === 'burnt') {
    b.state = 'idle';
    return [{ t: 'trash', i }];
  }
  if (b.state === 'done') {
    const bowl = target(s, (x) => !x.noodles);
    if (!bowl) return [{ t: 'wrong' }];
    bowl.noodles = true;
    b.state = 'idle';
    s.sel = { k: 'bowl', i: s.bowls.indexOf(bowl) };
    return [{ t: 'noodles', i: s.bowls.indexOf(bowl) }];
  }
  return [];
}

export function addBroth(s: Stall, br: Broth): Ev[] {
  if (s.phase !== 'day' || !menu(s.day).broths.includes(br)) return [];
  const bowl = target(s, (x) => !x.broth);
  if (!bowl) return [{ t: 'wrong' }];
  bowl.broth = br;
  s.sel = { k: 'bowl', i: s.bowls.indexOf(bowl) };
  return [{ t: 'broth', i: s.bowls.indexOf(bowl) }];
}

export function addTop(s: Stall, tp: Top): Ev[] {
  if (s.phase !== 'day' || !menu(s.day).tops.includes(tp)) return [];
  const bowl = target(s, (x) => !x.tops.includes(tp) && (x.noodles || !!x.broth));
  if (!bowl) return [{ t: 'wrong' }];
  bowl.tops.push(tp);
  s.sel = { k: 'bowl', i: s.bowls.indexOf(bowl) };
  return [{ t: 'top', i: s.bowls.indexOf(bowl) }];
}

export function tapSteamer(s: Stall, i: number): Ev[] {
  const st = s.steamers[i];
  if (!st || s.phase !== 'day') return [];
  if (st.state === 'idle') {
    st.state = 'cook';
    st.t = steamTime();
    return [{ t: 'cook', i }];
  }
  if (st.state === 'burnt') {
    st.state = 'idle';
    return [{ t: 'trash', i }];
  }
  if (st.state === 'done') {
    if (s.tray.length >= TRAY) return [{ t: 'wrong' }];
    s.tray.push('dumpling');
    st.state = 'idle';
    return [{ t: 'side' }];
  }
  return [];
}

export function pourTea(s: Stall): Ev[] {
  if (s.phase !== 'day' || !menu(s.day).tea) return [];
  if (s.tray.length >= TRAY) return [{ t: 'wrong' }];
  s.tray.push('tea');
  return [{ t: 'side' }];
}

export function select(s: Stall, k: 'bowl' | 'tray', i: number): Ev[] {
  if (s.phase !== 'day') return [];
  if (k === 'tray' && i >= s.tray.length) return [];
  // Tapping always picks the item up: ingredients auto-select their bowl, so a toggle would surprise.
  s.sel = { k, i };
  return [{ t: 'select' }];
}

export function trash(s: Stall): Ev[] {
  if (!s.sel) return [];
  if (s.sel.k === 'bowl') s.bowls[s.sel.i] = emptyBowl();
  else s.tray.splice(s.sel.i, 1);
  s.sel = null;
  return [{ t: 'trash' }];
}

const sameBowl = (b: Bowl, w: Want) => w.k === 'bowl' && b.noodles && b.broth === w.broth && b.tops.length === w.tops.length && w.tops.every((t) => b.tops.includes(t));

/** Hand the selected item to the customer in a seat. */
export function serve(s: Stall, seat: number): Ev[] {
  const c = s.customers.find((x) => x.seat === seat && !x.leaving);
  if (!c || !s.sel || s.phase !== 'day') return [];
  let slot: number;
  if (s.sel.k === 'bowl') {
    const b = s.bowls[s.sel.i]!;
    slot = c.wants.findIndex((w, i) => !c.got[i] && sameBowl(b, w));
    if (slot < 0) return [{ t: 'wrong' }];
    s.bowls[s.sel.i] = emptyBowl();
  } else {
    const side = s.tray[s.sel.i]!;
    slot = c.wants.findIndex((w, i) => !c.got[i] && w.k === side);
    if (slot < 0) return [{ t: 'wrong' }];
    s.tray.splice(s.sel.i, 1);
  }
  c.got[slot] = true;
  s.sel = null;
  const ev: Ev[] = [{ t: 'serve', seat }];
  if (c.got.every(Boolean)) {
    const base = c.wants.reduce((a, w) => a + priceOf(w), 0);
    const frac = c.patience / c.max;
    const tip = Math.round(base * frac * 0.5 * (1 + s.ups.tips * 0.25));
    const pay = base + tip;
    s.coins += pay;
    s.earned += pay;
    s.total += pay;
    s.served++;
    c.leaving = 1;
    c.happy = true;
    ev.push({ t: 'pay', seat, v: pay });
  }
  return ev;
}

export function step(s: Stall, dt: number): Ev[] {
  const ev: Ev[] = [];
  if (s.phase !== 'day') return ev;
  s.t += dt;
  for (const list of [s.burners, s.steamers]) {
    list.forEach((b, i) => {
      if (b.state === 'cook') {
        b.t -= dt;
        if (b.t <= 0) {
          b.state = 'done';
          b.t = BURN_AFTER;
          ev.push({ t: 'ready', i });
        }
      } else if (b.state === 'done') {
        b.t -= dt;
        if (b.t <= 0) {
          b.state = 'burnt';
          ev.push({ t: 'burnt', i });
        }
      }
    });
  }
  const gone = new Set<Customer>();
  for (const c of s.customers) {
    if (c.leaving > 0) {
      c.leaving -= dt * 1.5;
      if (c.leaving <= 0) gone.add(c);
      continue;
    }
    c.patience -= dt;
    if (c.patience <= 0) {
      c.leaving = 1;
      c.happy = false;
      s.lost++;
      ev.push({ t: 'angry', seat: c.seat });
    }
  }
  if (gone.size) s.customers = s.customers.filter((c) => !gone.has(c));
  if (s.t < DAY_LEN) {
    s.nextArrive -= dt;
    if (s.nextArrive <= 0) {
      const c = arrive(s);
      const gap = Math.max(4.2, 9.5 - s.day * 0.22) / DIFF[s.diff].rate;
      s.nextArrive = c ? gap * (0.7 + rand(s) * 0.6) : 1;
      if (c) ev.push({ t: 'arrive', seat: c.seat });
    }
  } else if (!s.customers.some((c) => !c.leaving)) {
    s.passed = s.earned >= goalFor(s);
    s.streak = s.passed ? s.streak + 1 : 0;
    s.phase = 'summary';
    ev.push({ t: 'end' });
  }
  return ev;
}

/** After the summary: on to the shop if the day was good, otherwise repeat it. */
export function afterSummary(s: Stall) {
  if (s.phase !== 'summary') return;
  if (!s.passed) {
    s.fails++;
    setupDay(s);
    return;
  }
  if (s.day >= DAYS - 1) {
    s.phase = 'done';
    return;
  }
  s.phase = 'shop';
}

export const upCost = (s: Stall, u: Up) => UP_COST[u][s.ups[u]] ?? 0;
export function buy(s: Stall, u: Up): boolean {
  if (s.phase !== 'shop' || s.ups[u] >= UP_MAX[u]) return false;
  if (u === 'steamer' && !menu(s.day + 1).dumpling) return false;
  const c = upCost(s, u);
  if (s.coins < c) return false;
  s.coins -= c;
  s.ups[u]++;
  return true;
}

export function nextDay(s: Stall) {
  if (s.phase !== 'shop') return;
  s.day++;
  s.fails = 0;
  setupDay(s);
}

export const score = (s: Stall) => s.total + s.day * 50 + (s.phase === 'done' ? 1500 : 0);
