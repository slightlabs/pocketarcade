import { describe, expect, it } from 'vitest';
import {
  cell, cycle, decode, designLevel, encode, erase, insert, isOpen, LEVELS, makeLevel, newDesign, newProgress, parse, partner, run, size, SIZE, starsFor, unlocked, WORLDS,
  type Level, type Program, type Token,
} from './logic';

const levels = Array.from({ length: LEVELS }, (_, i) => makeLevel(i));

/** Fewest steps and turns, ignoring loops. */
function shortest(l: Level): number {
  const key = (x: number, y: number, d: number, left: number[]) => `${x},${y},${d},${left.join()}`;
  let edge = [{ ...l.start, left: l.leaves }];
  const seen = new Set<string>();
  for (let n = 0; edge.length; n++) {
    const next: typeof edge = [];
    for (const s of edge) {
      if (!s.left.length) return n;
      for (const t of ['F', 'L', 'R'] as const) {
        const r = run({ ...l, start: s, leaves: [...s.left, -1] }, { main: [{ k: t }], star: [] });
        if (r.end === 'bump') continue;
        const at = r.steps[0]!.at;
        const left = s.left.filter((c) => c !== cell(at.x, at.y) || t !== 'F');
        const k = key(at.x, at.y, at.dir, left);
        if (!seen.has(k)) {
          seen.add(k);
          next.push({ ...at, left });
        }
      }
    }
    edge = next;
  }
  return Infinity;
}

describe('beetle code levels', () => {
  it('has forty, in four worlds', () => {
    expect(LEVELS).toBe(40);
    expect(WORLDS.reduce((a, b) => a + b)).toBe(LEVELS);
  });

  it('every level is solved by its own solution, using only the blocks on offer', () => {
    levels.forEach((l, i) => {
      expect(run(l, l.solution).end, `level ${i + 1}`).toBe('won');
      for (const t of [...l.solution.main, ...l.solution.star]) {
        if (t.k !== 'end') expect(l.blocks, `level ${i + 1}`).toContain(t.k);
        if (t.k === 'if') expect(l.conds, `level ${i + 1}`).toContain(t.c);
      }
    });
  });

  it('every garden fits the board, with the leaves and flowers on the path', () => {
    levels.forEach((l, i) => {
      for (const c of [...l.open, ...l.leaves, ...l.flowers, cell(l.start.x, l.start.y)]) {
        expect(c, `level ${i + 1}`).toBeGreaterThanOrEqual(0);
        expect(c, `level ${i + 1}`).toBeLessThan(SIZE * SIZE);
        expect(l.open.has(c), `level ${i + 1}`).toBe(true);
      }
    });
  });

  it('world 1 pars are the true shortest, and later pars beat the long way round', () => {
    levels.forEach((l, i) => {
      const n = shortest(l);
      if (i < WORLDS[0]!) expect(l.par, `level ${i + 1}`).toBe(n);
      else expect(l.par, `level ${i + 1}`).toBeLessThan(n);
    });
  });

  it('every solution fits the space for blocks', () => {
    for (const l of levels) {
      expect(l.solution.main.length).toBeLessThanOrEqual(16);
      expect(l.solution.star.length).toBeLessThanOrEqual(16);
    }
  });
});

describe('beetle code language', () => {
  const l = levels[0]!;
  it('reports bumps, stopping short and never stopping', () => {
    expect(run(l, parse('LF')).end).toBe('bump');
    expect(run(l, parse('F')).end).toBe('short');
    expect(run(l, parse('U[]')).end).toBe('forever');
    expect(run(l, parse('U[L]')).end).toBe('forever');
    expect(run(l, parse('P|P')).end).toBe('forever');
    expect(run(l, parse('9[9[9[9[L]]]]')).end).toBe('forever');
    expect(run(l, parse('')).end).toBe('short');
  });

  it('runs loops inside loops and points at the right block', () => {
    const r = run(l, parse('2[2[L]]FFF'));
    expect(r.end).toBe('won');
    expect(r.steps.map((s) => s.i)).toEqual([2, 2, 2, 2, 5, 6, 7]);
  });
});

describe('beetle code editing', () => {
  const balanced = (list: Token[]) => {
    let d = 0;
    for (const t of list) {
      if (isOpen(t)) d++;
      if (t.k === 'end') d--;
      if (d < 0) return false;
    }
    return d === 0;
  };

  it('keeps brackets paired through any edits', () => {
    let seed = 7;
    const r = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
    const p: Program = { main: [], star: [] };
    const some: Token[] = [{ k: 'F' }, { k: 'rep', n: 3 }, { k: 'if', c: 'wall' }, { k: 'until' }];
    for (let k = 0; k < 2000; k++) {
      const cur = { list: 'main' as const, i: r(p.main.length + 1) };
      const next = r(5) < 3 && p.main.length < 30 ? insert(p, cur, { ...some[r(4)]! }) : erase(p, cur);
      expect(next.i).toBeGreaterThanOrEqual(0);
      expect(next.i).toBeLessThanOrEqual(p.main.length);
      expect(balanced(p.main)).toBe(true);
    }
  });

  it('erasing a loop keeps what was inside', () => {
    const a = parse('F3[LR]');
    expect(erase(a, { list: 'main', i: 2 })).toEqual({ list: 'main', i: 1 });
    expect(a.main.map((t) => t.k)).toEqual(['F', 'L', 'R']);
    const b = parse('F3[LR]F');
    expect(partner(b.main, 4)).toBe(1);
    expect(erase(b, { list: 'main', i: 5 }).i).toBe(3);
    expect(size(b)).toBe(4);
  });

  it('cycles counts and questions', () => {
    const t: Token = { k: 'rep', n: 9 };
    cycle(t, []);
    expect(t.n).toBe(2);
    const q: Token = { k: 'if', c: 'left' };
    cycle(q, ['wall', 'left']);
    expect(q.c).toBe('wall');
  });
});

describe('beetle code progress and shared levels', () => {
  it('gives stars for short programs', () => {
    expect([4, 5, 7, 8].map((n) => starsFor(n, 4))).toEqual([3, 2, 2, 1]);
  });

  it('opens levels in order, and the first of each world', () => {
    const p = newProgress();
    expect([0, 1, 8, 9, 18, 29].map((i) => unlocked(p, i))).toEqual([true, false, true, false, true, true]);
    p.stars[0] = 1;
    expect(unlocked(p, 1)).toBe(true);
  });

  it('round-trips a built level through a link', () => {
    const d = newDesign();
    d.tiles[0] = 'flower';
    const code = encode(d, 12);
    expect(code).toMatch(/^[\w-]+$/);
    expect(decode(code)).toEqual({ design: d, par: 12 });
    expect(run(designLevel(d), parse('U[F]')).end).toBe('won');
  });

  it('rejects broken links', () => {
    const code = encode(newDesign(), 3);
    for (const bad of ['', '1', code.slice(1), `${code}A`, code.replace(/.$/, '!'), `2${code.slice(1)}`, `1${'_'.repeat(code.length - 1)}`, `1AAB${'A'.repeat(code.length - 4)}`])
      expect(decode(bad), bad).toBeNull();
  });
});
