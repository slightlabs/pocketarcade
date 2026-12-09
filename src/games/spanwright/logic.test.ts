import { describe, expect, it } from 'vitest';
import { addBeam, anchors, beamNear, cost, LEVELS, newProgress, points, removeBeam, score, starsFor, templateTruss, testDesign, unlocked, type Design } from './logic';

const empty = (): Design => ({ joints: [], beams: [] });

describe('Spanwright', () => {
  it('beams start from existing points, add joints, and respect length and material rules', () => {
    const lv = LEVELS[2]!;
    const d = empty();
    expect(addBeam(lv, d, 120, 200, 160, 200, 'road')).toBe('blocked'); // no point at 120,200
    expect(addBeam(lv, d, 100, 200, 160, 200, 'road')).toBe('ok');
    expect(d.joints).toEqual([[160, 200]]);
    expect(addBeam(lv, d, 160, 200, 100, 200, 'wood')).toBe('dup');
    expect(addBeam(lv, d, 160, 200, 260, 200, 'road')).toBe('long');
    expect(addBeam(lv, d, 160, 200, 200, 200, 'steel')).toBe('steel');
    expect(addBeam(lv, d, 100, 200, 60, 240, 'wood')).toBe('blocked'); // inside the bank
  });

  it('removing a beam drops orphaned joints and reindexes', () => {
    const lv = LEVELS[2]!;
    const d = empty();
    addBeam(lv, d, 100, 200, 160, 200, 'road');
    addBeam(lv, d, 160, 200, 200, 200, 'road');
    addBeam(lv, d, 200, 200, 260, 200, 'road');
    expect(d.joints).toHaveLength(2);
    removeBeam(lv, d, beamNear(lv, d, 130, 202));
    // The joint at 160 is still used by the middle beam.
    expect(d.joints).toHaveLength(2);
    removeBeam(lv, d, beamNear(lv, d, 180, 200));
    expect(d.joints).toEqual([[200, 200]]);
    const p = points(lv, d);
    expect(d.beams.map((b) => [p[b.a], p[b.b]])).toEqual([[[200, 200], [260, 200]]]);
  });

  it('costs scale with length and material', () => {
    const lv = LEVELS[0]!;
    const d = empty();
    addBeam(lv, d, 140, 200, 220, 200, 'road');
    expect(cost(lv, d)).toBe(96);
    expect(anchors(lv)).toHaveLength(4);
  });

  it('a bare road sags and snaps over a wide gap', () => {
    const lv = LEVELS[6]!;
    const d = empty();
    let x = lv.gx0;
    for (const nx of [120, 180, 240, lv.gx1]) {
      addBeam(lv, d, x, lv.by0, nx, lv.by0, 'road');
      x = nx;
    }
    const sim = testDesign(lv, d);
    expect(sim.phase).toBe('fail');
    expect(sim.beams.some((b) => b.broken)).toBe(true);
  });

  it('every bridge can be crossed within budget, even on Hard', () => {
    LEVELS.forEach((lv, i) => {
      let ok = false;
      for (const [depth, above] of [[40, false], [60, false], [80, false], [60, true]] as const) {
        for (const mat of lv.steel ? (['wood', 'steel'] as const) : (['wood'] as const)) {
          const d = templateTruss(lv, mat, depth, above);
          if (cost(lv, d) > lv.budget) continue;
          if (testDesign(lv, d, 'hard').phase === 'pass') ok = true;
          if (ok) break;
        }
        if (ok) break;
      }
      expect(ok, `bridge ${i + 1}`).toBe(true);
    });
  }, 120000);

  it('stars reward thrift; over budget passes without stars', () => {
    const lv = LEVELS[0]!;
    expect(starsFor(lv, lv.budget * 0.7)).toBe(3);
    expect(starsFor(lv, lv.budget * 0.85)).toBe(2);
    expect(starsFor(lv, lv.budget)).toBe(1);
    expect(starsFor(lv, lv.budget + 1)).toBe(0);
  });

  it('bridges unlock one after another', () => {
    const p = newProgress();
    expect(unlocked(p, 0)).toBe(true);
    expect(unlocked(p, 1)).toBe(false);
    p.passed[0] = true;
    p.stars[0] = 2;
    expect(unlocked(p, 1)).toBe(true);
    expect(score(p)).toBe(250);
  });
});
