import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import { COLS, MAP_COUNT, budget, connected, generateMap, mapSeed, reach, regionOf, sees, starsFor, type MapDef } from './logic';

const flat = (over: Partial<MapDef> = {}): MapDef => ({
  height: new Array(99).fill(1),
  kind: new Array(99).fill('land'),
  station: 94,
  villages: [4],
  range: 4.5,
  par: 0,
  plan: [],
  ...over,
});

describe('ridgecall', () => {
  it('sees over flat ground within range, never beyond it', () => {
    const m = flat();
    expect(sees(m, 94, 94 - COLS * 4)).toBe(true);
    expect(sees(m, 94, 94 - COLS * 5)).toBe(false);
  });

  it('a hill between two masts blocks the signal; water never does', () => {
    const height = new Array(99).fill(1);
    height[94 - COLS * 2] = 6;
    expect(sees(flat({ height }), 94, 94 - COLS * 4)).toBe(false);
    const kind = new Array(99).fill('land');
    kind[94 - COLS * 2] = 'water';
    expect(sees(flat({ kind }), 94, 94 - COLS * 4)).toBe(true);
  });

  it('villages receive but never pass the signal on', () => {
    // A village halfway: it can see the far one, but relays nothing.
    const m = flat({ villages: [94 - COLS * 3, 94 - COLS * 7] });
    expect(connected(m, [])).toBe(1);
    expect(connected(m, [94 - COLS * 4])).toBe(2);
    expect(reach(m, []).has(94 - COLS * 7)).toBe(false);
  });

  it('every map is fixed by its seed and its stored plan connects every village within budget', () => {
    for (let k = 0; k < MAP_COUNT; k++) {
      const a = generateMap(regionOf(k), createRng(mapSeed(k)));
      const b = generateMap(regionOf(k), createRng(mapSeed(k)));
      expect(a.height).toEqual(b.height);
      expect(a.villages).toEqual(b.villages);
      expect(connected(a, a.plan), `map ${k + 1}`).toBe(a.villages.length);
      expect(a.par).toBe(a.plan.length);
      expect(a.par).toBeLessThan(budget(a));
      for (const r of a.plan) expect(a.kind[r]).toBe('land');
    }
  }, 60000);

  it('stars from relays against par', () => {
    expect(starsFor(3, 3)).toBe(3);
    expect(starsFor(2, 3)).toBe(3);
    expect(starsFor(4, 3)).toBe(2);
    expect(starsFor(6, 3)).toBe(1);
  });
});
