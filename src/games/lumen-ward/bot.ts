/** A simple strategy used by tests to check balance (not shipped in the game UI). */
import {
  build,
  COLS,
  distanceField,
  placeProblem,
  ROWS,
  routeFromEntry,
  startWave,
  step,
  TOWERS,
  towerAt,
  upgrade,
  upgradeCost,
  type TowerKind,
  type WardState,
} from './logic';

/** Score a spot: path cells within range, plus how much it lengthens the route. */
function value(s: WardState, kind: TowerKind, c: number, r: number): number {
  const trial: WardState = { ...s, towers: [...s.towers, { kind, c, r, level: 1, spent: 0, cooldown: 0 }] };
  trial.dist = distanceField(trial);
  const route = routeFromEntry(trial);
  const covered = route.filter((p) => Math.hypot(p.c - c, p.r - r) <= TOWERS[kind].range).length;
  return covered + (route.length - routeFromEntry(s).length) * 0.5;
}

/** Spend gold: new towers where they cover the most path, then upgrades. Lower `skill` adds noise. */
export function botBuild(s: WardState, skill = 1, rng: () => number = Math.random): void {
  for (let guard = 0; guard < 40; guard++) {
    const n = s.towers.length;
    const kind: TowerKind = n % 4 === 3 ? 'frost' : n % 6 === 5 ? 'pulse' : 'beam';
    let best: { c: number; r: number; v: number } | null = null;
    if (s.gold >= TOWERS[kind].cost) {
      for (let r = 0; r < ROWS; r++)
        for (let c = 0; c < COLS; c++) {
          if (towerAt(s, c, r) || placeProblem(s, c, r)) continue;
          const v = value(s, kind, c, r) + (rng() < 1 - skill ? rng() * 20 : 0);
          if (!best || v > best.v) best = { c, r, v };
        }
    }
    if (best && (s.towers.length < 8 || rng() < 0.5)) {
      build(s, kind, best.c, best.r);
      continue;
    }
    const up = s.towers.filter((t) => t.kind !== 'prism' && upgradeCost(t) && upgradeCost(t) <= s.gold).sort((a, b) => a.level - b.level)[0];
    if (up) {
      upgrade(s, up.c, up.r);
      continue;
    }
    if (best) {
      build(s, kind, best.c, best.r);
      continue;
    }
    break;
  }
}

/** Play a whole game at 30 steps per second; returns the final state. */
export function playGame(s: WardState, strategy: (s: WardState) => void): WardState {
  while (s.phase === 'build' || s.phase === 'wave') {
    if (s.phase === 'build') {
      strategy(s);
      startWave(s);
    }
    for (let i = 0; i < 30 * 600 && s.phase === 'wave'; i++) step(s, 1 / 30);
  }
  return s;
}
