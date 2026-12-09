import { describe, expect, it } from 'vitest';
import { adopt, build, createPark, GATE, goalMet, GOALS, idx, nextYear, penAppeal, penHappy, rating, release, speciesCount, spawnRate, step, viewable, type Park } from './logic';

const fresh = (): Park => {
  const p = createPark(11, 'normal');
  // Clear the scenery so tests are predictable.
  for (const cell of p.cells) if (cell.k === 'tree' || cell.k === 'pond') cell.k = 'grass';
  p.money = 5000;
  return p;
};
const avenue = (p: Park, to = 3) => {
  for (let r = GATE.r; r >= to; r--) build(p, 'path', GATE.c, r);
};
const run = (p: Park, secs: number) => {
  for (let t = 0; t < secs; t += 0.1) step(p, 0.1);
};

describe('Wildmoor', () => {
  it('starts with a gate, a short avenue and money', () => {
    const p = createPark(3, 'normal');
    expect(p.cells[idx(GATE.c, GATE.r)]!.k).toBe('path');
    expect(p.money).toBe(1200);
    expect(p.cells.filter((c, i) => i % 13 === GATE.c && (c.k === 'tree' || c.k === 'pond'))).toHaveLength(0);
  });

  it('builds paths and amenities for money; refuses when broke or blocked', () => {
    const p = fresh();
    expect(build(p, 'path', GATE.c, 10)).toBe('ok');
    expect(build(p, 'path', GATE.c, 10)).toBe('blocked');
    expect(p.money).toBe(4994);
    p.money = 10;
    expect(build(p, 'kiosk', 0, 0)).toBe('money');
    expect(build(p, 'clear', GATE.c, 10)).toBe('ok');
    expect(p.money).toBe(13);
  });

  it('habitats need room and an unlocked biome', () => {
    const p = fresh();
    expect(build(p, 'pen', 3, 10, 'meadow')).toBe('ok');
    expect(build(p, 'pen', 4, 11, 'meadow')).toBe('blocked');
    expect(build(p, 'pen', 9, 4, 'arctic')).toBe('locked');
    expect(p.pens).toHaveLength(1);
    expect(p.cells[idx(4, 11)]!.k).toBe('pen');
  });

  it('adopting fills a habitat with one kind, up to four', () => {
    const p = fresh();
    build(p, 'pen', 3, 10, 'meadow');
    const id = p.pens[0]!.id;
    expect(adopt(p, id, 'zebra')).toBe('biome');
    expect(adopt(p, id, 'goat')).toBe('ok');
    expect(adopt(p, id, 'rabbit')).toBe('mixed');
    for (let k = 0; k < 3; k++) adopt(p, id, 'goat');
    expect(adopt(p, id, 'goat')).toBe('full');
    release(p, id);
    expect(p.pens[0]!.count).toBe(3);
    expect(speciesCount(p)).toBe(1);
  });

  it('company and nearby trees make animals happier', () => {
    const p = fresh();
    build(p, 'pen', 3, 10, 'meadow');
    const pen = p.pens[0]!;
    adopt(p, pen.id, 'deer');
    const alone = penHappy(p, pen);
    adopt(p, pen.id, 'deer');
    build(p, 'tree', 1, 10);
    build(p, 'tree', 5, 9);
    expect(penHappy(p, pen)).toBeGreaterThan(alone + 30);
  });

  it('visitors only see habitats beside a path, and those raise the rating', () => {
    const p = fresh();
    build(p, 'pen', 4, 10, 'savanna');
    const pen = p.pens[0]!;
    adopt(p, pen.id, 'giraffe');
    adopt(p, pen.id, 'giraffe');
    build(p, 'clear', GATE.c, 13);
    expect(viewable(p, pen)).toBe(false);
    const before = rating(p);
    avenue(p);
    expect(viewable(p, pen)).toBe(true);
    expect(rating(p)).toBeGreaterThan(before);
    expect(penAppeal(pen)).toBeGreaterThan(20);
  });

  it('visitors arrive, pay, watch animals, buy food and leave', () => {
    const p = fresh();
    avenue(p);
    build(p, 'pen', 4, 10, 'savanna');
    for (let k = 0; k < 3; k++) adopt(p, p.pens[0]!.id, 'lion');
    build(p, 'kiosk', GATE.c + 1, 13);
    const money = p.money;
    run(p, 120);
    expect(p.totalVisitors).toBeGreaterThan(3);
    expect(p.happyLeft + p.sadLeft).toBeGreaterThan(0);
    expect(p.money).toBeGreaterThan(money);
  });

  it('higher ticket prices bring fewer visitors', () => {
    const p = fresh();
    p.ratingSmooth = 3;
    p.ticket = 5;
    const cheap = spawnRate(p);
    p.ticket = 35;
    expect(spawnRate(p)).toBeLessThan(cheap);
  });

  it('a year ends with a goal check; meeting it opens the next year', () => {
    const p = fresh();
    p.month = 11;
    p.t = 39.95;
    p.yearVisitors = GOALS[0]!.visitors;
    p.ratingSmooth = 3;
    expect(goalMet(p)).toBe(false); // no species yet
    p.yearVisitors = 0;
    run(p, 0.2);
    expect(p.phase).toBe('yearEnd');
    expect(p.yearPassed).toBe(false);
    nextYear(p);
    expect(p.year).toBe(1);
    expect(p.elapsed).toBe(1);
  });

  it('three months in debt closes the sanctuary', () => {
    const p = fresh();
    build(p, 'pen', 4, 10, 'savanna');
    adopt(p, p.pens[0]!.id, 'lion');
    p.money = -50;
    p.nextVisitor = 1e9;
    for (let m = 0; m < 3 && p.phase === 'play'; m++) {
      p.t = 39.95;
      run(p, 0.2);
    }
    expect(p.phase).toBe('lost');
  });
});
