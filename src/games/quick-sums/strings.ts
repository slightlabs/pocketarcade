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
  rightAnswers: 'Right answers',
  topic: (t: string) =>
    t.startsWith('x')
      ? `the ${t.slice(1)}s`
      : ({
          add: 'adding', sub: 'taking away', mul: 'times', div: 'dividing', missing: 'missing numbers', twostep: 'two-step sums',
          simplify: 'simplifying', same: 'adding like fractions', unlike: 'adding unlike fractions', of: 'fractions of numbers',
        } as Record<string, string>)[t] ?? t,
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
  rightAnswers: 'Aciertos',
  topic: (t) =>
    t.startsWith('x')
      ? `la tabla del ${t.slice(1)}`
      : ({
          add: 'las sumas', sub: 'las restas', mul: 'las multiplicaciones', div: 'las divisiones', missing: 'los números que faltan',
          twostep: 'los cálculos de dos pasos', simplify: 'simplificar', same: 'sumar con igual denominador',
          unlike: 'sumar con distinto denominador', of: 'fracciones de un número',
        } as Record<string, string>)[t] ?? t,
  share: (mode, n, seconds, best) =>
    `PocketArcade Quick Sums (${mode}) · ${n} ${n === 1 ? 'acierto' : 'aciertos'} en ${seconds} s, mejor racha ${best}`,
};

// Chinese
const zh: typeof en = {
  correct: (n) => `答对 ${n}`,
  status: (n, streak) => `答对 ${n}${streak >= 3 ? ` · 连对 ${streak}` : ''}`,
  streak: (n, bonus) => `连对 ${n} · +${bonus}`,
  typeIt: '输入答案：会自动检查',
  pickIt: '选出答案',
  notQuite: (solution) => `不太对：${solution}`,
  of: '×',
  modes: { tables: '乘法表', mixed: '混合', fractions: '分数' },
  rightAnswers: '答对数',
  topic: (t) =>
    t.startsWith('x')
      ? `${t.slice(1)} 的乘法`
      : ({
          add: '加法', sub: '减法', mul: '乘法', div: '除法', missing: '填空', twostep: '两步运算',
          simplify: '约分', same: '同分母加法', unlike: '异分母加法', of: '求一个数的几分之几',
        } as Record<string, string>)[t] ?? t,
  share: (mode, n, seconds, best) => `PocketArcade 速算（${mode}）· ${seconds} 秒答对 ${n} 题，最长连对 ${best}`,
};

export const STRINGS = { en, es, zh };
