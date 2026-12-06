import type { Difficulty } from '../shared/difficulty';

const en = {
  status: (l: Difficulty): string => ({ easy: 'Find 3 differences', normal: 'Find 5 differences', hard: 'Find 7 differences' })[l],
  found: (f: number, all: number) => `${f} of ${all} found`,
  allFound: 'All found!',
  hint: 'Hint',
  share: (l: Difficulty, secs: number, wrong: number) =>
    `Spot the Difference: all ${{ easy: 3, normal: 5, hard: 7 }[l]} in ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}${wrong ? ` (${wrong} wrong tap${wrong === 1 ? '' : 's'})` : ''}`,
};

const es: typeof en = {
  status: (l) => ({ easy: 'Encuentra 3 diferencias', normal: 'Encuentra 5 diferencias', hard: 'Encuentra 7 diferencias' })[l],
  found: (f, all) => `${f} de ${all}`,
  allFound: '¡Todas!',
  hint: 'Pista',
  share: (l, secs, wrong) =>
    `Las diferencias: las ${{ easy: 3, normal: 5, hard: 7 }[l]} en ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}${wrong ? ` (${wrong} fallo${wrong === 1 ? '' : 's'})` : ''}`,
};

export const STRINGS = { en, es };
