import type { Difficulty } from '../shared/difficulty';

const en = {
  status: (l: Difficulty): string => ({ easy: '6 pairs', normal: '8 pairs', hard: '10 pairs' })[l],
  turns: (n: number) => `${n} turn${n === 1 ? '' : 's'}`,
  found: (f: number, all: number) => `${f} of ${all} pairs`,
  allFound: 'All found!',
  share: (l: Difficulty, turns: number) => `Memory Match: ${{ easy: 6, normal: 8, hard: 10 }[l]} pairs in ${turns} turns`,
};

const es: typeof en = {
  status: (l) => ({ easy: '6 parejas', normal: '8 parejas', hard: '10 parejas' })[l],
  turns: (n) => `${n} turno${n === 1 ? '' : 's'}`,
  found: (f, all) => `${f} de ${all} parejas`,
  allFound: '¡Todas!',
  share: (l, turns) => `Parejas: ${{ easy: 6, normal: 8, hard: 10 }[l]} parejas en ${turns} turnos`,
};

export const STRINGS = { en, es };
