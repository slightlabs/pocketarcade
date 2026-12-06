import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/math';
import {
  BISHOP,
  BLACK,
  KING,
  KNIGHT,
  PAWN,
  QUEEN,
  ROOK,
  WHITE,
  WIN_POINTS,
  bestMove,
  inCheck,
  legalMoves,
  makeMove,
  newPosition,
  notation,
  outcome,
  play,
  winPoints,
  type Move,
  type Position,
} from './logic';

/** Square from algebraic, e.g. "e4". */
const sq = (s: string) => (8 - Number(s[1])) * 8 + 'abcdefgh'.indexOf(s[0]!);

/** Position from a FEN string (pieces, side, castling, en passant). */
function fen(f: string): Position {
  const [board, side, castle, ep] = f.split(' ');
  const p = newPosition();
  p.cells = new Array<number>(64).fill(0);
  let i = 0;
  for (const ch of board!) {
    if (ch === '/') continue;
    if (/\d/.test(ch)) i += Number(ch);
    else {
      const t = { p: PAWN, n: KNIGHT, b: BISHOP, r: ROOK, q: QUEEN, k: KING }[ch.toLowerCase()]!;
      p.cells[i++] = t | (ch === ch.toLowerCase() ? BLACK : WHITE);
    }
  }
  p.turn = side === 'w' ? WHITE : BLACK;
  p.castling = (castle!.includes('K') ? 1 : 0) | (castle!.includes('Q') ? 2 : 0) | (castle!.includes('k') ? 4 : 0) | (castle!.includes('q') ? 8 : 0);
  p.ep = ep && ep !== '-' ? sq(ep) : -1;
  p.seen = new Map();
  return p;
}

/** Count leaf positions at a depth (standard rule check). */
function perft(p: Position, depth: number): number {
  if (depth === 0) return 1;
  let n = 0;
  for (const m of legalMoves(p)) {
    const next = { ...p, cells: [...p.cells] };
    makeMove(next, m);
    n += perft(next, depth - 1);
  }
  return n;
}

const move = (p: Position, from: string, to: string, promo?: number): Move => {
  const m = legalMoves(p).find((x) => x.from === sq(from) && x.to === sq(to) && (promo === undefined || x.promo === promo));
  if (!m) throw new Error(`illegal ${from}${to}`);
  return m;
};

describe('chess', () => {
  it('counts moves from the start correctly (perft 1–3)', () => {
    const p = newPosition();
    expect(perft(p, 1)).toBe(20);
    expect(perft(p, 2)).toBe(400);
    expect(perft(p, 3)).toBe(8902);
  });

  it('counts a tricky middlegame correctly (castling, en passant, promotion)', () => {
    // The well-known "Kiwipete" test position.
    const p = fen('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq -');
    expect(perft(p, 1)).toBe(48);
    expect(perft(p, 2)).toBe(2039);
  });

  it('castles both ways, but not through check', () => {
    const p = fen('r3k2r/8/8/8/8/8/8/R3K2R w KQkq -');
    const castles = legalMoves(p).filter((m) => m.castle);
    expect(castles.map((m) => m.to).sort()).toEqual([sq('c1'), sq('g1')].sort());
    play(p, move(p, 'e1', 'g1'));
    expect(p.cells[sq('f1')]).toBe(ROOK | WHITE);
    expect(p.castling & 3).toBe(0);
    // A rook covering f1 stops short castling.
    const q = fen('4kr2/8/8/8/8/8/8/R3K2R w KQ -');
    expect(legalMoves(q).filter((m) => m.castle).map((m) => m.to)).toEqual([sq('c1')]);
  });

  it('captures en passant and promotes to the chosen piece', () => {
    const p = fen('4k3/8/8/3Pp3/8/8/8/4K3 w - e6');
    const ep = move(p, 'd5', 'e6');
    expect(ep.ep).toBe(true);
    play(p, ep);
    expect(p.cells[sq('e5')]).toBe(0);

    const q = fen('4k3/1P6/8/8/8/8/8/4K3 w - -');
    expect(legalMoves(q).filter((m) => m.from === sq('b7'))).toHaveLength(4);
    play(q, move(q, 'b7', 'b8', KNIGHT));
    expect(q.cells[sq('b8')]).toBe(KNIGHT | WHITE);
  });

  it('spots checkmate, stalemate and draws', () => {
    // Fool's mate.
    const p = newPosition();
    for (const [a, b] of [
      ['f2', 'f3'],
      ['e7', 'e5'],
      ['g2', 'g4'],
      ['d8', 'h4'],
    ])
      play(p, move(p, a!, b!));
    expect(inCheck(p)).toBe(true);
    expect(outcome(p)).toEqual({ over: true, winner: BLACK, reason: 'mate' });

    expect(outcome(fen('7k/5Q2/6K1/8/8/8/8/8 b - -'))).toEqual({ over: true, winner: null, reason: 'stalemate' });
    expect(outcome(fen('8/8/4k3/8/8/2B5/4K3/8 w - -'))).toMatchObject({ over: true, reason: 'material' });

    const r = newPosition();
    for (let k = 0; k < 2; k++)
      for (const [a, b] of [
        ['g1', 'f3'],
        ['g8', 'f6'],
        ['f3', 'g1'],
        ['f6', 'g8'],
      ])
        play(r, move(r, a!, b!));
    expect(outcome(r)).toMatchObject({ over: true, reason: 'repetition' });

    const f = fen('4k3/8/8/8/8/8/8/R3K3 w - -');
    f.halfmove = 100;
    expect(outcome(f)).toMatchObject({ over: true, reason: 'fifty' });
  });

  it('the computer mates in one and grabs a hanging queen', () => {
    const mate = fen('6k1/5ppp/8/8/8/8/8/R5K1 w - -');
    const m = bestMove(mate, 'normal', createRng(1))!;
    expect([m.from, m.to]).toEqual([sq('a1'), sq('a8')]);

    const hang = fen('4k3/8/8/3q4/8/8/8/3RK3 w - -');
    const h = bestMove(hang, 'normal', createRng(2))!;
    expect(h.to).toBe(sq('d5'));
  });

  it('writes moves in short algebraic notation', () => {
    const p = newPosition();
    expect(notation(p, move(p, 'g1', 'f3'))).toBe('Nf3');
    expect(notation(p, move(p, 'e2', 'e4'))).toBe('e4');
    const c = fen('r3k2r/8/8/8/8/8/8/R3K2R w KQkq -');
    expect(notation(c, move(c, 'e1', 'c1'))).toBe('O-O-O');
    const m = fen('6k1/5ppp/8/8/8/8/8/R5K1 w - -');
    expect(notation(m, move(m, 'a1', 'a8'))).toBe('Ra8#');
  });

  it('scores a win by level and material', () => {
    const p = fen('4k3/8/8/8/8/8/PPP5/R3K3 w - -');
    expect(winPoints(p, WHITE, 'hard')).toBe(WIN_POINTS.hard + 10 * 8);
  });
});
