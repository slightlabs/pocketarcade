const en = {
  correct: (n: number) => `${n} correct`,
  status: (n: number, streak: number) => `${n} correct${streak >= 3 ? ` · streak ${streak}` : ''}`,
  streak: (n: number, bonus: number) => `Streak ${n} · +${bonus}`,
  typeIt: 'Type the answer: it checks itself',
  pickIt: 'Pick the answer',
  notQuite: (solution: string) => `Not quite: ${solution}`,
  /** The word in "3/4 of 20". */
  of: 'of',
  modes: { tables: 'tables', mixed: 'mixed', fractions: 'fractions' },
  share: (mode: string, n: number, seconds: number, best: number) =>
    `PocketArcade Quick Sums (${mode}) · ${n} correct in ${seconds}s, best streak ${best}`,
};

const es: typeof en = {
  correct: (n) => `${n} ${n === 1 ? 'acierto' : 'aciertos'}`,
  status: (n, streak) => `${n} ${n === 1 ? 'acierto' : 'aciertos'}${streak >= 3 ? ` · racha ${streak}` : ''}`,
  streak: (n, bonus) => `Racha ${n} · +${bonus}`,
  typeIt: 'Escribe la respuesta: se comprueba sola',
  pickIt: 'Elige la respuesta',
  notQuite: (solution) => `Casi: ${solution}`,
  of: 'de',
  modes: { tables: 'tablas', mixed: 'mixto', fractions: 'fracciones' },
  share: (mode, n, seconds, best) =>
    `PocketArcade Quick Sums (${mode}) · ${n} ${n === 1 ? 'acierto' : 'aciertos'} en ${seconds} s, mejor racha ${best}`,
};

export const STRINGS = { en, es };
