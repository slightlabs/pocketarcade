import { describe, expect, it } from 'vitest';
import { allMoves, ATT, BOARDS, create, DEF, KING, LEVELS, play, targets, think, type State } from './logic';
import { STRINGS } from './strings';

const set = (s: State, rows: string[]) => {
  s.b = Uint8Array.from(rows.join('').split('').map((c) => '.adK'.indexOf(c)));
  return s;
};

describe('king’s flight', () => {
  it('has fair boards and names', () => {
    for (const s of Object.values(STRINGS)) expect(new Set(s.names).size).toBe(LEVELS.length);
    for (const [k, rows] of Object.entries(BOARDS)) {
      expect(rows.every((r) => r.length === rows.length), k).toBe(true);
      const n = (c: string) => rows.join('').split(c).length - 1;
      expect(n('K')).toBe(1);
      expect(n('a'), k).toBeGreaterThan(n('d'));
    }
  });
  it.each(LEVELS.map((_, i) => [i + 1]))('level %i can be won from your side', (n) => {
    const won = Array.from({ length: 10 }, (_, k) => k + 1).some((seed) => {
      const s = create(n - 1, seed);
      while (!s.winner) expect(play(s, s.turn === s.you ? think(s, 2) : think(s, s.lv.depth, s.lv.slip))).toBe(true);
      return s.winner === s.you;
    });
    expect(won).toBe(true);
  }, 90_000);
  it('slides like a rook and keeps soldiers off the corners and throne', () => {
    const s = set(create(0, 1), ['...a...', '.......', '.......', '.......', '.......', '.......', 'K......']);
    expect(targets(s, 3)).not.toContain(0);
    expect(targets(s, 3)).not.toContain(24);
    expect(targets(s, 3)).toContain(45); // passes over the empty throne
    expect(targets(s, 42)).toContain(0);
  });
  it('captures between two, but not by stepping in between', () => {
    const s = set(create(0, 1), ['.......', '.d.....', 'a.a....', '.......', '...K...', '.......', '.......']);
    s.turn = DEF;
    play(s, { from: 8, to: 15 });
    expect(s.b[15]).toBe(DEF);
    const t = set(create(0, 1), ['.......', '..a....', 'ad.....', '.......', '...K...', '.......', '.......']);
    play(t, { from: 9, to: 16 });
    expect(t.b[15]).toBe(0);
  });
  it('takes the king with two in the open and four by the throne', () => {
    const s = set(create(0, 1), ['.......', '...a...', '.......', '.......', '.......', '.....a.', '....K.a']);
    s.b[48] = 0;
    s.b[45] = ATT;
    play(s, { from: 40, to: 47 });
    expect(s.winner).toBe(ATT);
    const t = set(create(0, 1), ['.......', '.......', '..a....', '..a.Ka.', '.......', '.......', '.......']);
    t.b[18] = 0;
    play(t, { from: 23, to: 16 });
    expect(t.winner).toBe(null);
  });
  it('ends when the king reaches a corner', () => {
    const s = set(create(0, 1), ['...a...', '.......', '.......', '.......', '.......', '.......', '..K....']);
    s.turn = DEF;
    play(s, { from: 44, to: 42 });
    expect(s.winner).toBe(DEF);
    expect(s.b[42]).toBe(KING);
  });
  it('puts the board back after thinking', () => {
    const s = create(4, 3);
    const was = [...s.b];
    think(s, 2);
    expect([...s.b]).toEqual(was);
    expect(s.winner).toBe(null);
    expect(allMoves(s).length).toBeGreaterThan(20);
  });
});
