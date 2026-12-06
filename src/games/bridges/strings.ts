import type { Difficulty } from '../shared/difficulty';

const en = {
  status: (l: Difficulty): string => ({ easy: 'Small sea', normal: 'Medium sea', hard: 'Large sea' })[l],
  legend: 'Drag from an island to bridge it. Link them all.',
  solved: 'Solved!',
  hintsUsed: (n: number) => (n ? `${n} hint${n === 1 ? '' : 's'}` : 'No hints'),
  hint: 'Hint',
  share: (l: Difficulty, secs: number, hints: number) =>
    `Bridges (${l}) solved in ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}${hints ? ` with ${hints} hint${hints === 1 ? '' : 's'}` : ''}`,
};

const es: typeof en = {
  status: (l) => ({ easy: 'Mar pequeño', normal: 'Mar mediano', hard: 'Mar grande' })[l],
  legend: 'Arrastra desde una isla para tender un puente. Únelas todas.',
  solved: '¡Resuelto!',
  hintsUsed: (n) => (n ? `${n} pista${n === 1 ? '' : 's'}` : 'Sin pistas'),
  hint: 'Pista',
  share: (l, secs, hints) =>
    `Puentes (${{ easy: 'fácil', normal: 'normal', hard: 'difícil' }[l]}) resuelto en ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}${hints ? ` con ${hints} pista${hints === 1 ? '' : 's'}` : ''}`,
};

export const STRINGS = { en, es };
