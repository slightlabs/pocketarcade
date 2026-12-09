import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import {
  advance, biting, buyGear, coolerSize, createReel, createTide, DAYS, FISH, GEAR_COST, HABITATS, land, roll, sail, score,
  sellAll, species, stepReel, valueOf, type TideState,
} from './logic';

describe('Tidecraft', () => {
  it('has six species in each of four habitats, each catchable in some weather', () => {
    expect(FISH).toHaveLength(24);
    for (let h = 0; h < HABITATS.length; h++) expect(FISH.filter((f) => f.at === h)).toHaveLength(6);
    expect(new Set(FISH.map((f) => f.id)).size).toBe(24);
  });

  it('only fish for this place, time and weather bite', () => {
    const s = createTide(1);
    s.t = 0.5;
    const day = biting(s).map((f) => f.id);
    expect(day).toContain('sardine');
    expect(day).not.toContain('eel');
    expect(day).not.toContain('bass');
    s.t = 0.95;
    expect(biting(s).map((f) => f.id)).toContain('eel');
    s.weather = 'rain';
    expect(biting(s).map((f) => f.id)).toContain('bass');
    expect(biting(s).every((f) => f.at === 0)).toBe(true);
  });

  it('rolls sizes within each species range', () => {
    const s = createTide(2);
    for (let i = 0; i < 200; i++) {
      const c = roll(s);
      const f = FISH.find((x) => x.id === c.id)!;
      expect(c.size).toBeGreaterThanOrEqual(f.size[0]);
      expect(c.size).toBeLessThanOrEqual(f.size[1]);
    }
  });

  it('holding over a lazy fish catches it; letting go loses it', () => {
    const s = createTide(3);
    const rnd = createRng(3);
    const r = createReel(s, { id: 'sardine', size: 15 });
    let res: string | null = null;
    // Chase the fish: hold when the zone is below it.
    for (let t = 0; t < 30 && !res; t += 1 / 60) res = stepReel(r, 1 / 60, r.zone + r.zoneH / 2 < r.fish, rnd);
    expect(res).toBe('caught');
    const q = createReel(s, { id: 'viper', size: 30 });
    q.fish = 0.95;
    let out: string | null = null;
    for (let t = 0; t < 30 && !out; t += 1 / 60) out = stepReel(q, 1 / 60, false, () => 0.99);
    expect(out).toBe('lost');
  });

  it('a better rod widens the zone', () => {
    const s = createTide(4);
    const a = createReel(s, { id: 'bass', size: 40 }).zoneH;
    s.gear.rod = 3;
    expect(createReel(s, { id: 'bass', size: 40 }).zoneH).toBeGreaterThan(a);
  });

  it('landing logs species and records; the cooler has a limit', () => {
    const s = createTide(5);
    expect(land(s, { id: 'bream', size: 22 }).first).toBe(true);
    expect(land(s, { id: 'bream', size: 30 }).record).toBe(true);
    expect(s.log.bream).toEqual({ n: 2, best: 30 });
    for (let i = 0; i < coolerSize(s); i++) land(s, { id: 'sardine', size: 15 });
    expect(s.cooler).toHaveLength(coolerSize(s));
    expect(land(s, { id: 'sardine', size: 15 }).full).toBe(true);
  });

  it('sells only at the harbour, and bigger fish are worth more', () => {
    const s = createTide(6);
    expect(valueOf({ id: 'bass', size: 70 })).toBeGreaterThan(valueOf({ id: 'bass', size: 35 }));
    land(s, { id: 'bass', size: 50 });
    s.at = 1;
    expect(sellAll(s)).toBe(0);
    s.at = 0;
    const v = sellAll(s);
    expect(v).toBe(valueOf({ id: 'bass', size: 50 }));
    expect(s.coins).toBe(40 + v);
    expect(s.cooler).toHaveLength(0);
  });

  it('gear costs coins and the boat unlocks deeper water', () => {
    const s = createTide(7);
    expect(sail(s, 1)).toEqual([]);
    expect(s.at).toBe(0);
    s.coins = 10000;
    expect(buyGear(s, 'boat')).toBe(true);
    expect(s.coins).toBe(10000 - GEAR_COST.boat[0]!);
    sail(s, 1);
    expect(s.at).toBe(1);
    expect(buyGear(s, 'rod')).toBe(false);
  });

  it('days roll weather, and the season ends after day 30', () => {
    const s: TideState = createTide(8);
    const seen = new Set<string>();
    for (let d = 0; d < DAYS - 2; d++) advance(s, 1).forEach((w) => seen.add(w));
    expect(seen.size).toBeGreaterThan(1);
    expect(s.phase).toBe('play');
    advance(s, 5);
    expect(s.phase).toBe('done');
  });

  it('logging every species ends the season early with a bonus', () => {
    const s = createTide(9);
    for (const f of FISH) land(s, { id: f.id, size: f.size[0] });
    expect(species(s)).toBe(24);
    expect(s.phase).toBe('done');
    expect(score(s)).toBeGreaterThanOrEqual(24 * 150 + 3000);
  });
});
