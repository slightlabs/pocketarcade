const en = {
  status: (n: number) => `Highest tile: ${n}`,
  goal: 'Goal',
  moves: 'Moves',
  undo: (n: number) => `↶ Undo ${n}`,
  won: (n: number) => `Tile ${n} reached!`,
  keepGoing: 'Keep sliding for a higher score',
};

const es: typeof en = {
  status: (n) => `Ficha más alta: ${n}`,
  goal: 'Meta',
  moves: 'Movimientos',
  undo: (n) => `↶ Deshacer ${n}`,
  won: (n) => `¡Ficha ${n} lograda!`,
  keepGoing: 'Sigue deslizando para más puntos',
};

export const STRINGS = { en, es };
