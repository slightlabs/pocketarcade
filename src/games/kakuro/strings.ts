import type { Difficulty } from '../shared/difficulty';

const en = {
  status: (l: Difficulty): string => ({ easy: 'Small grid', normal: 'Medium grid', hard: 'Large grid' })[l],
  goal: 'Tap a white cell, then a number',
  solved: 'Solved!',
  hintsUsed: (n: number) => (n ? `${n} hint${n === 1 ? '' : 's'}` : 'No hints'),
  across: 'Across',
  down: 'Down',
  hint: 'Hint',
  share: (l: Difficulty, secs: number, hints: number) =>
    `Kakuro (${l}) solved in ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}${hints ? ` with ${hints} hint${hints === 1 ? '' : 's'}` : ''}`,
};

const es: typeof en = {
  status: (l) => ({ easy: 'Cuadrícula pequeña', normal: 'Cuadrícula mediana', hard: 'Cuadrícula grande' })[l],
  goal: 'Toca una casilla blanca y luego un número',
  solved: '¡Resuelto!',
  hintsUsed: (n) => (n ? `${n} pista${n === 1 ? '' : 's'}` : 'Sin pistas'),
  across: 'Horiz.',
  down: 'Vert.',
  hint: 'Pista',
  share: (l, secs, hints) =>
    `Kakuro (${{ easy: 'fácil', normal: 'normal', hard: 'difícil' }[l]}) resuelto en ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}${hints ? ` con ${hints} pista${hints === 1 ? '' : 's'}` : ''}`,
};

export const STRINGS = { en, es };
