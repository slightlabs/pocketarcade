/**
 * Last Stone: take turns taking stones from one pile. Whoever takes the last stone wins
 * (or loses, on the last levels). The computer never slips, but you start in a winning position.
 */
export interface Rule {
  /** How many may be taken at once; null for any number. */
  takes: number[] | null;
  lastLoses: boolean;
  /** Which winning idea explains it. */
  idea: 'cycle' | 'odd' | 'nim' | 'capped' | 'misere';
}
export interface Game {
  piles: number[];
  rule: Rule;
}
export interface Move {
  pile: number;
  take: number;
}

export const allowed = (r: Rule, size: number, take: number) => take >= 1 && take <= size && (!r.takes || r.takes.includes(take));
export function moves(piles: number[], r: Rule): Move[] {
  return piles.flatMap((size, pile) => Array.from({ length: size }, (_, i) => i + 1).filter((take) => allowed(r, size, take)).map((take) => ({ pile, take })));
}
export const play = (piles: number[], m: Move) => piles.map((n, i) => (i === m.pile ? n - m.take : n));

const memos = new Map<string, Map<string, boolean>>();
/** Can the player to move force a win? */
export function winning(piles: number[], r: Rule): boolean {
  const id = `${r.takes?.join() ?? '*'}${r.lastLoses}`;
  let memo = memos.get(id);
  if (!memo) memos.set(id, (memo = new Map()));
  const key = piles.filter(Boolean).sort((a, b) => a - b).join();
  const known = memo.get(key);
  if (known !== undefined) return known;
  const list = moves(piles, r);
  // With no move left, the other player took the last stone.
  const out = list.length === 0 ? r.lastLoses : list.some((m) => !winning(play(piles, m), r));
  memo.set(key, out);
  return out;
}
export const winningMove = (piles: number[], r: Rule): Move | null => moves(piles, r).find((m) => !winning(play(piles, m), r)) ?? null;

/** The computer: a winning move if there is one, else a small one that keeps the game going. */
export function reply(piles: number[], r: Rule, rng: () => number): Move {
  const win = winningMove(piles, r);
  if (win) return win;
  const list = moves(piles, r);
  const least = Math.min(...list.map((m) => m.take));
  const small = list.filter((m) => m.take <= least + 1);
  return small[Math.floor(rng() * small.length)]!;
}

const upTo = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
export function makeGame(rng: () => number, level: number): Game {
  const int = (lo: number, hi: number) => lo + Math.floor(rng() * (hi - lo + 1));
  for (;;) {
    let piles: number[];
    let rule: Rule;
    if (level < 3) {
      piles = [int(6 + level * 2, 9 + level * 3)];
      rule = { takes: upTo(3), lastLoses: false, idea: 'cycle' };
    } else if (level < 6) {
      piles = [int(13, 21)];
      rule = { takes: upTo(level === 3 ? 4 : level === 4 ? 5 : 2), lastLoses: false, idea: 'cycle' };
    } else if (level < 9) {
      piles = [int(3, 8), int(3, 8)];
      rule = { takes: null, lastLoses: false, idea: 'nim' };
    } else if (level < 13) {
      piles = [int(1, 4), int(2, 6), int(3, 7)];
      rule = { takes: null, lastLoses: false, idea: 'nim' };
    } else if (level < 17) {
      piles = [int(3, 9), int(4, 10), int(5, 11)];
      rule = { takes: upTo(3), lastLoses: false, idea: 'capped' };
    } else if (level < 20) {
      piles = [int(13, 22)];
      rule = { takes: level === 17 ? [1, 3, 4] : level === 18 ? [1, 2, 4] : [1, 4], lastLoses: false, idea: 'odd' };
    } else if (level < 25) {
      piles = [int(1, 5), int(2, 6), int(3, 7), int(4, 8)];
      rule = { takes: null, lastLoses: false, idea: 'nim' };
    } else if (level < 28) {
      piles = [int(1, 4), int(2, 5), int(3, 7)];
      rule = { takes: null, lastLoses: true, idea: 'misere' };
    } else {
      piles = [int(1, 5), int(2, 6), int(3, 7), int(4, 7)];
      rule = { takes: null, lastLoses: true, idea: 'misere' };
    }
    if (!winning(piles, rule)) continue;
    // There must be a wrong move to make, and more than one turn to play.
    const list = moves(piles, rule);
    const good = list.filter((m) => !winning(play(piles, m), rule)).length;
    if (good * 2 > list.length || piles.reduce((a, b) => a + b, 0) < 6) continue;
    return { piles, rule };
  }
}
