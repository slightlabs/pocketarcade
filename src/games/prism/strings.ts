const en = {
  complete: (day: string) => `Daily ${day} complete`,
  status: (day: string, n: number, moves: number, par: number) => `Daily ${day} · Puzzle ${n}/5 · Moves ${moves} · Par ${par}`,
  solved: 'Solved!',
  points: (p: number) => `+${p} points`,
};

const es: typeof en = {
  complete: (day) => `Diaria del ${day} completada`,
  status: (day, n, moves, par) => `Diaria ${day} · Puzle ${n}/5 · ${moves} mov. · Par ${par}`,
  solved: '¡Resuelto!',
  points: (p) => `+${p} puntos`,
};

export const STRINGS = { en, es };
