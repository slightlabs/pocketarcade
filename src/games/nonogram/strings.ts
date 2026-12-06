const en = {
  status: (n: number) => `${n}×${n} grid`,
  goal: 'Match every row and column clue',
  solved: 'Solved!',
  hintsUsed: (n: number) => (n ? `${n} hint${n === 1 ? '' : 's'}` : 'No hints'),
  fill: 'Fill',
  cross: 'Cross',
  hint: 'Hint',
  share: (n: number, secs: number, hints: number) =>
    `Nonogram ${n}×${n} solved in ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}${hints ? ` with ${hints} hint${hints === 1 ? '' : 's'}` : ''}`,
};

const es: typeof en = {
  status: (n) => `Cuadrícula de ${n}×${n}`,
  goal: 'Cumple las pistas de filas y columnas',
  solved: '¡Resuelto!',
  hintsUsed: (n) => (n ? `${n} pista${n === 1 ? '' : 's'}` : 'Sin pistas'),
  fill: 'Rellenar',
  cross: 'Marcar',
  hint: 'Pista',
  share: (n, secs, hints) =>
    `Nonograma ${n}×${n} resuelto en ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}${hints ? ` con ${hints} pista${hints === 1 ? '' : 's'}` : ''}`,
};

export const STRINGS = { en, es };
