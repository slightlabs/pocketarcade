import type { Difficulty } from '../shared/difficulty';

const en = {
  status: (l: Difficulty): string => ({ easy: 'Count to 5', normal: 'Count to 10', hard: 'Count to 15' })[l],
  round: (n: number, all: number) => `Round ${n} of ${all}`,
  howMany: 'How many',
  share: (right: number, all: number) => `Count Up: ${right} of ${all} right first time!`,
};

const es: typeof en = {
  status: (l) => ({ easy: 'Cuenta hasta 5', normal: 'Cuenta hasta 10', hard: 'Cuenta hasta 15' })[l],
  round: (n, all) => `Ronda ${n} de ${all}`,
  howMany: '¿Cuántos',
  share: (right, all) => `A contar: ¡${right} de ${all} a la primera!`,
};

export const STRINGS = { en, es };
