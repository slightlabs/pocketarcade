import { describe, expect, it } from 'vitest';
import { generate, LEVELS, move, newProgress, OPT, parOf, path, restart, score, solved, spec, start, stars, totalStars, undo, unlocked, type Level } from './logic';

// Push-optimal BFS over (boxes, player-region) states.
function solve(L: Level, limit = 400000): number {
  const { w, cells, goals } = L;
  const D = [-w, 1, w, -1];
  const reach = (player: number, boxes: Set<number>) => {
    const seen = new Set([player]);
    const q = [player];
    while (q.length) { const c = q.pop()!; for (const d of D) { const n = c + d; if (cells[n] === 0 && !boxes.has(n) && !seen.has(n)) { seen.add(n); q.push(n); } } }
    return seen;
  };
  const key = (b: number[], region: Set<number>) => b.slice().sort((x, y) => x - y).join(',') + '|' + Math.min(...region);
  let frontier: [number[], number][] = [[L.boxes.slice(), L.player]];
  const seen = new Set<string>();
  seen.add(key(L.boxes, reach(L.player, new Set(L.boxes))));
  for (let depth = 0; depth < 200 && frontier.length; depth++) {
    const next: [number[], number][] = [];
    for (const [b, p] of frontier) {
      if (b.every((x) => goals.includes(x))) return depth;
      const bs = new Set(b);
      const region = reach(p, bs);
      for (let i = 0; i < b.length; i++) for (const d of D) {
        const from = b[i]! - d, to = b[i]! + d;
        if (!region.has(from) || cells[to] !== 0 || bs.has(to)) continue;
        const nb = b.slice(); nb[i] = to;
        const k = key(nb, reach(b[i]!, new Set(nb)));
        if (seen.has(k)) continue;
        seen.add(k);
        if (seen.size > limit) return -2;
        next.push([nb, b[i]!]);
      }
    }
    frontier = next;
  }
  return -1;
}

describe('Lily Shove', () => {
  it('generates the same level every time, with crates and pads to match', () => {
    const a = generate(5);
    const b = generate(5);
    expect(a).toEqual(b);
    expect(a.boxes).toHaveLength(spec(5).boxes);
    expect(a.goals).toHaveLength(a.boxes.length);
    expect(a.cells[a.player]).toBe(0);
  });

  it('the first levels are solvable in exactly the recorded fewest pushes', () => {
    for (let lv = 0; lv < 4; lv++) expect(solve(generate(lv))).toBe(OPT[lv]);
  });

  it('every level has a par table entry and gets bigger over the campaign', () => {
    expect(OPT).toHaveLength(LEVELS);
    expect(parOf(0)).toBeGreaterThanOrEqual(OPT[0]!);
    expect(spec(LEVELS - 1).boxes).toBeGreaterThan(spec(0).boxes);
  });

  it('moves into walls are refused, crates are pushed, and undo rewinds', () => {
    const p = start(0);
    const { w, cells } = p.level;
    let tried = 0;
    for (let d = 0; d < 4; d++) {
      const to = p.player + [-w, 1, w, -1][d]!;
      const res = move(p, d);
      if (cells[to] === 1) expect(res).toBeNull();
      if (res) {
        tried++;
        expect(undo(p)).toBe(true);
      }
    }
    expect(tried).toBeGreaterThan(0);
    expect(p.moves).toBe(0);
  });

  it('a push moves the crate and counts; a crate cannot push another', () => {
    const p = start(0);
    const { w } = p.level;
    // Build a tiny scene: frog, crate, free tile to the right.
    p.level.cells = p.level.cells.map(() => 0);
    p.player = 2 * w + 1;
    p.boxes = [2 * w + 2, 5 * w + 5];
    expect(move(p, 1)).toBe('push');
    expect(p.boxes[0]).toBe(2 * w + 3);
    expect(p.pushes).toBe(1);
    p.boxes = [2 * w + 3, 2 * w + 4];
    expect(move(p, 1)).toBeNull();
  });

  it('solving marks the level won and awards stars against par', () => {
    const p = start(0);
    p.boxes = p.level.goals.slice();
    expect(solved(p)).toBe(true);
    p.pushes = p.level.par;
    expect(stars(p)).toBe(3);
    p.pushes = p.level.par * 3;
    expect(stars(p)).toBe(1);
    restart(p);
    expect(p.boxes).toEqual(p.level.boxes);
  });

  it('walks around crates to a tapped tile', () => {
    const p = start(2);
    const target = p.level.cells.findIndex((c, i) => c === 0 && !p.boxes.includes(i) && i !== p.player);
    const route = path(p, target);
    if (route) {
      for (const d of route) expect(move(p, d)).toBe('move');
      expect(p.player).toBe(target);
    }
    expect(path(p, 0)).toBeNull();
  });

  it('levels unlock in order and stars add up to the score', () => {
    const pr = newProgress();
    expect(unlocked(pr, 0)).toBe(true);
    expect(unlocked(pr, 1)).toBe(false);
    pr.stars[0] = 3;
    expect(unlocked(pr, 1)).toBe(true);
    expect(totalStars(pr)).toBe(3);
    expect(score(pr)).toBe(350);
  });
});
