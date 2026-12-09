import { describe, expect, it } from 'vitest';
import { activeNow, buyBait, buyUpgrade, cast, caughtSpecies, create, dismiss, maxDepth, SPECIES, SPECIES_N, SPOTS, step, strike, SURF, travel, UPG_COST, valueOf, type Ev, type Game } from './logic';

const run = (g: Game, secs: number, until?: (e: Ev[]) => boolean) => {
  for (let t = 0; t < secs; t += 1 / 30) {
    const ev = step(g, 1 / 30);
    if (until?.(ev)) return ev;
  }
  return [];
};
const hook = (g: Game, sp: number, len: number) => {
  g.fish = [{ sp, len, x: 200, y: 320, vx: 0, vy: 0, dir: 1, interest: 0, wander: 0, shy: 0 }];
  g.mode = 'bite';
  g.biter = 0;
  g.lure = { x: 200, y: 320, vx: 0, vy: 0 };
  expect(strike(g)).toBe(true);
};

describe('Reedwater', () => {
  it('thirty species, six per water, with sensible data', () => {
    expect(SPECIES_N).toBe(30);
    for (let s = 0; s < SPOTS.length; s++) expect(SPECIES.filter((x) => x.spot === s)).toHaveLength(6);
    for (const sp of SPECIES) {
      expect(sp.len[0]).toBeLessThan(sp.len[1]);
      expect(sp.bait.length).toBeGreaterThan(0);
    }
  });

  it('a cast flies, splashes down and sinks to the line’s depth', () => {
    const g = create(3, 'normal');
    expect(g.fish.length).toBeGreaterThan(0);
    g.mode = 'charge';
    cast(g, 0.8);
    expect(g.mode).toBe('flying');
    const ev = run(g, 4, (e) => e.some((x) => x.t === 'splash'));
    expect(ev.some((x) => x.t === 'splash')).toBe(true);
    expect(g.mode).toBe('sinking');
    g.fish = [];
    run(g, 8);
    expect(g.lure.y).toBeCloseTo(SURF + maxDepth(g), 0);
  });

  it('fish come to a bait they like and bite', () => {
    const g = create(5, 'normal');
    g.mode = 'sinking';
    g.lure = { x: 200, y: 300, vx: 0, vy: 0 };
    g.fish = [{ sp: 0, len: 12, x: 240, y: 300, vx: 0, vy: 0, dir: -1, interest: 0, wander: 0, shy: 0 }];
    g.spawnT = 99;
    const lureY = maxDepth(g) + SURF;
    g.lure.y = Math.min(300, lureY);
    g.fish[0]!.y = g.lure.y;
    const ev = run(g, 20, (e) => e.some((x) => x.t === 'bite'));
    expect(ev.some((x) => x.t === 'bite')).toBe(true);
    expect(g.mode).toBe('bite');
  });

  it('steady reeling lands a fish: coins, journal entry, new-species flag', () => {
    const g = create(7, 'normal');
    hook(g, 0, 14);
    g.holding = true;
    run(g, 30, (e) => e.some((x) => x.t === 'land'));
    expect(g.mode).toBe('caught');
    expect(g.last?.isNew).toBe(true);
    expect(g.coins).toBeGreaterThan(0);
    expect(caughtSpecies(g)).toBe(1);
    dismiss(g);
    expect(g.mode).toBe('idle');
  });

  it('cranking a monster on starter tackle snaps the line; slack lets it run off', () => {
    const g = create(9, 'hard');
    hook(g, 29, 240);
    g.holding = true;
    const ev = run(g, 30, (e) => e.some((x) => x.t === 'snap' || x.t === 'land'));
    expect(ev.some((x) => x.t === 'snap')).toBe(true);
    const g2 = create(9, 'normal');
    hook(g2, 29, 240);
    g2.holding = false;
    const ev2 = run(g2, 60, (e) => e.some((x) => x.t === 'escape'));
    expect(ev2.some((x) => x.t === 'escape')).toBe(true);
  });

  it('only fish of this water and this hour spawn', () => {
    const g = create(11, 'normal');
    for (const f of g.fish) {
      expect(SPECIES[f.sp]!.spot).toBe(0);
      expect(activeNow(SPECIES[f.sp]!, 6)).toBe(true);
    }
  });

  it('tackle, bait and new waters cost coins; better line reaches deeper', () => {
    const g = create(1, 'normal');
    expect(buyUpgrade(g, 'line')).toBe(false);
    expect(travel(g, 1)).toBe(false);
    g.coins = 10000;
    const d0 = maxDepth(g);
    expect(buyUpgrade(g, 'line')).toBe(true);
    expect(g.coins).toBe(10000 - UPG_COST('line', 1));
    expect(maxDepth(g)).toBeGreaterThan(d0);
    expect(buyBait(g, 'minnow')).toBe(true);
    expect(g.bait).toBe('minnow');
    expect(travel(g, 1)).toBe(true);
    expect(g.spot).toBe(1);
    expect(g.fish.every((f) => SPECIES[f.sp]!.spot === 1)).toBe(true);
  });

  it('bigger fish are worth more, and Easy pays a little better', () => {
    expect(valueOf(5, 80, 'normal')).toBeGreaterThan(valueOf(5, 40, 'normal'));
    expect(valueOf(5, 60, 'easy')).toBeGreaterThan(valueOf(5, 60, 'hard'));
  });
});
