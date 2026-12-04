import { STRINGS } from './strings';
import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import {
  buy,
  buyMax,
  buyPrice,
  buyStall,
  CARTS,
  createMarket,
  DAYS,
  GOODS,
  knownEvents,
  load,
  nextDay,
  sell,
  sellAll,
  sellPrice,
  space,
  STALL,
  upgradeCart,
  type MarketState,
} from './logic';

function playOut(s: MarketState, strategy: (s: MarketState) => void) {
  while (!s.done) {
    strategy(s);
    nextDay(s);
  }
  return s.gold;
}

/** Uses the news: buy goods that are about to be in demand, sell when the day comes. */
function planner(s: MarketState) {
  for (let i = 0; i < GOODS.length; i++) {
    const now = knownEvents(s).find((e) => e.good === i && e.day <= s.day);
    if (now && now.mult > 1) sellAll(s, i);
    else if (s.cargo[i]! && sellPrice(s, i) > s.paid[i]! * 1.25) sellAll(s, i);
  }
  for (const e of knownEvents(s)) if (e.day > s.day && e.mult > 1.3) buyMax(s, e.good);
  if (s.day === DAYS) for (let i = 0; i < GOODS.length; i++) sellAll(s, i);
}

describe('Market Day', () => {
  it('the same seed gives the same market', () => {
    const a = createMarket(createRng(5));
    const b = createMarket(createRng(5));
    for (let d = 0; d < DAYS; d++) {
      expect(a.morning).toEqual(b.morning);
      expect(a.news).toEqual(b.news);
      nextDay(a);
      nextDay(b);
    }
  });

  it('buying raises the price, selling lowers it, and a quick flip loses money', () => {
    const s = createMarket(createRng(2));
    const start = s.gold;
    const p0 = buyPrice(s, 1);
    expect(buy(s, 1)).toBe(true);
    expect(buyPrice(s, 1)).toBeGreaterThanOrEqual(p0);
    expect(sell(s, 1)).toBe(true);
    expect(s.gold).toBeLessThan(start);
    expect(sell(s, 1)).toBe(false);
  });

  it('the cart has limited space, and upgrades cost gold', () => {
    const s = createMarket(createRng(3));
    s.gold = 10_000;
    expect(buyMax(s, 0)).toBe(CARTS[0]!.space);
    expect(load(s)).toBe(space(s));
    expect(upgradeCart(s)).toBe(true);
    expect(space(s)).toBe(CARTS[1]!.space);
    expect(buy(s, 0)).toBe(true);
  });

  it('a stall pays every morning', () => {
    const s = createMarket(createRng(4));
    s.gold = STALL.cost;
    expect(buyStall(s)).toBe(true);
    expect(buyStall(s)).toBe(false);
    nextDay(s);
    expect(s.gold).toBe(STALL.income);
  });

  it('news is announced before it happens, and moves the price', () => {
    let checked = 0;
    for (let seed = 1; seed <= 10; seed++) {
      const s = createMarket(createRng(seed), 'normal');
      while (!s.done) {
        for (const e of knownEvents(s)) {
          if (e.day !== s.day) continue;
          // The usual price is base × trend; the event multiplies it.
          const usual = GOODS[e.good]!.base * s.trend[e.good]!;
          expect(e.mult > 1 ? s.morning[e.good]! > usual * 1.2 : s.morning[e.good]! < usual * 0.85).toBe(true);
          checked++;
        }
        nextDay(s);
      }
    }
    expect(checked).toBeGreaterThan(10);
  });

  it('leftover goods are sold at half price at the end', () => {
    const s = createMarket(createRng(6));
    while (s.day < DAYS) nextDay(s);
    buy(s, 0);
    const half = Math.floor(sellPrice(s, 0) / 2);
    const before = s.gold;
    nextDay(s);
    expect(s.done).toBe(true);
    expect(s.gold).toBe(before + half);
  });

  it('planning around the news beats doing nothing', () => {
    let better = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const idle = playOut(createMarket(createRng(seed)), () => {});
      const planned = playOut(createMarket(createRng(seed)), planner);
      if (planned > idle * 1.5) better++;
    }
    expect(better).toBeGreaterThanOrEqual(9);
  });

  it('every piece of news can be worded in each language', () => {
    const s = createMarket(createRng(4));
    for (let d = 0; d < 14; d++) nextDay(s);
    expect(s.events.length).toBeGreaterThan(0);
    for (const e of s.events) {
      expect(STRINGS.en.news[e.news]!(STRINGS.en.goods[e.good]!.toLowerCase())).toBe(e.text);
      expect(STRINGS.es.news[e.news]!(STRINGS.es.goods[e.good]!.toLowerCase())).toMatch(/[a-z]/);
    }
  });
});
