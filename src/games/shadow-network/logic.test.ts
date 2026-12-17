import { describe, expect, it } from 'vitest';
import { advise, check, clue, create, decoy, HOME, income, LEVELS, linked, nextDay, open, recruit, result, step } from './logic';
import { STRINGS } from './strings';

describe('shadow network', () => {
  it('names every level', () => {
    for (const s of Object.values(STRINGS)) expect(new Set(s.names).size).toBe(LEVELS.length);
  });
  it.each(LEVELS.map((lv, i) => [i + 1, lv] as const))('city %i can be done by reasoning, and punishes haste', (n, lv) => {
    const s = create(n - 1);
    expect(s.people.filter((p) => p.kind === 'target')).toHaveLength(lv.targets);
    expect(s.people.filter((p) => p.trap)).toHaveLength(lv.traps);
    expect(s.people.some((p) => p.trap && p.kind === 'target')).toBe(false);
    for (let k = 0; !result(s); k++) {
      expect(k).toBeLessThan(500);
      if (!advise(s)?.()) nextDay(s);
      expect(s.cash).toBeGreaterThanOrEqual(0);
    }
    expect(result(s)).toMatchObject({ won: true, stars: 3 });
    const rash = create(n - 1);
    while (!result(rash)) {
      const next = rash.people.flatMap((p, i) => (open(rash, i) && rash.cash >= p.price ? [i] : [])).sort((a, b) => rash.people[a]!.y - rash.people[b]!.y)[0];
      if (next === undefined) nextDay(rash);
      else recruit(rash, next);
    }
    expect(result(rash)!.won).toBe(false);
  });
  it('gives each agent the right number and only links through neighbours', () => {
    const s = create(3);
    s.cash = 99;
    for (const [i] of s.people.entries()) expect(clue(s, i)).toBe(s.near[i]!.filter((t) => s.people[t]!.trap).length);
    const far = s.people.findIndex((_, i) => i !== HOME && !s.near[HOME]!.includes(i));
    expect(recruit(s, far)).toBe(false);
    const friend = s.near[HOME]!.find((i) => !s.people[i]!.trap)!;
    expect(recruit(s, friend)).toBe(true);
    expect(linked(s).has(friend)).toBe(true);
  });
  it('raises the alarm for an informer, and a check finds one safely', () => {
    const s = create(0);
    s.cash = 99;
    const [a, b] = s.near[HOME]!;
    s.people[a!]!.trap = s.people[b!]!.trap = true;
    expect(check(s, a!)).toBe(true);
    expect(s.woken).toBe(0);
    expect(recruit(s, a!)).toBe(false);
    expect(recruit(s, b!)).toBe(true);
    expect(s.woken).toBe(1);
    expect(s.people[b!]!.mine).toBe(false);
  });
  it('sends the inspector after agents, or after a decoy', () => {
    const s = create(6);
    s.cash = 99;
    const next = s.near[s.hunter]!.find((i) => i !== HOME)!;
    Object.assign(s.people[next]!, { mine: true, known: true, trap: false });
    expect(step(s)).toBe(next);
    const price = s.people[next]!.price;
    nextDay(s);
    expect(s.news).toEqual({ kind: 'caught', at: next });
    expect(s.people[next]).toMatchObject({ mine: false, price: price + 1 });
    const bait = s.near[s.hunter]!.find((i) => i !== HOME)!;
    expect(decoy(s, bait)).toBe(true);
    expect(step(s)).toBe(bait);
  });
  it('does nothing when nobody is chosen', () => {
    const s = create(6);
    expect([recruit(s, -1), check(s, -1), decoy(s, -1)]).toEqual([false, false, false]);
    expect(s.lure).toBeNull();
  });
  it('is paid more by linked bankers only', () => {
    const s = create(0);
    const was = income(s);
    const bank = s.people.findIndex((_, i) => i && !s.near[HOME]!.includes(i));
    Object.assign(s.people[bank]!, { kind: 'banker', mine: true });
    expect(income(s)).toBe(was);
    const near = s.near[HOME]![0]!;
    Object.assign(s.people[near]!, { kind: 'banker', mine: true });
    expect(income(s)).toBeGreaterThan(was);
  });
});
