/** Rule explanations, built by logic.ts as it makes each question. */
const enRules = {
  more: (d: number) => `Each number is ${d} more than the one before.`,
  less: (d: number) => `Each number is ${d} less than the one before.`,
  times: (r: number) => `Each number is ${r === 2 ? 'double' : 'three times'} the one before.`,
  alternate: (a: number, b: number) => `The steps take turns: add ${a}, then add ${b}.`,
  squares: (s: number) => `These are square numbers: ${s}×${s}, ${s + 1}×${s + 1}, … ${s + 5}×${s + 5}.`,
  growing: (d: number) => `The gaps grow by one each time: +${d}, +${d + 1}, +${d + 2}, …`,
  sumOfTwo: 'Each number is the sum of the two before it.',
  doublePlusOne: 'Each number is double the one before, plus 1.',
  woven: (a: number, b: number) => `Two sequences take turns: one goes up by ${a}, the other down by ${b}.`,
  triangle: 'The gaps grow by one each time (these are triangle numbers).',
  primes: 'These are prime numbers: each can only be divided by 1 and itself.',
  multiplyAdd: (m: number, d: number) => `The steps take turns: multiply by ${m}, then add ${d}.`,
  cubes: (s: number) => `These are cube numbers: ${s}×${s}×${s}, ${s + 1}×${s + 1}×${s + 1}, …`,
  grid: {
    shape: { rows: 'each row keeps one shape', cols: 'each column keeps one shape', latin: 'every row has each shape once' },
    count: { rows: 'each row keeps the same number', cols: 'the count goes 1, 2, 3 across each row', latin: 'every row has 1, 2 and 3 once' },
    fill: { rows: 'each row keeps one fill', cols: 'each column keeps one fill', latin: 'every row has each fill once' },
  },
};

const esRules: typeof enRules = {
  more: (d) => `Cada número es ${d} más que el anterior.`,
  less: (d) => `Cada número es ${d} menos que el anterior.`,
  times: (r) => `Cada número es ${r === 2 ? 'el doble' : 'el triple'} del anterior.`,
  alternate: (a, b) => `Los pasos se alternan: suma ${a}, luego suma ${b}.`,
  squares: (s) => `Son números cuadrados: ${s}×${s}, ${s + 1}×${s + 1}, … ${s + 5}×${s + 5}.`,
  growing: (d) => `Los saltos crecen de uno en uno: +${d}, +${d + 1}, +${d + 2}, …`,
  sumOfTwo: 'Cada número es la suma de los dos anteriores.',
  doublePlusOne: 'Cada número es el doble del anterior, más 1.',
  woven: (a, b) => `Dos series se alternan: una sube de ${a} en ${a}, la otra baja de ${b} en ${b}.`,
  triangle: 'Los saltos crecen de uno en uno (son números triangulares).',
  primes: 'Son números primos: solo se pueden dividir entre 1 y entre sí mismos.',
  multiplyAdd: (m, d) => `Los pasos se alternan: multiplica por ${m}, luego suma ${d}.`,
  cubes: (s) => `Son números cúbicos: ${s}×${s}×${s}, ${s + 1}×${s + 1}×${s + 1}, …`,
  grid: {
    shape: { rows: 'cada fila tiene una sola figura', cols: 'cada columna tiene una sola figura', latin: 'cada fila tiene cada figura una vez' },
    count: { rows: 'cada fila tiene la misma cantidad', cols: 'la cantidad va 1, 2, 3 en cada fila', latin: 'cada fila tiene 1, 2 y 3 una vez' },
    fill: { rows: 'cada fila tiene un solo relleno', cols: 'cada columna tiene un solo relleno', latin: 'cada fila tiene cada relleno una vez' },
  },
};

export type RuleWords = typeof enRules;

const en = {
  rules: enRules,
  level: (n: number) => `Level ${n}`,
  streak: (n: number) => `Streak ${n}`,
  lives: (n: number) => `Lives ${n}`,
  status: (level: number, lives: number) => `Level ${level} · Lives ${lives}`,
  whatNext: 'What comes next?',
  whichPiece: 'Which piece completes the grid?',
  correct: (p: number) => `Correct! +${p}`,
  outOfLives: 'Out of lives',
  notQuite: 'Not quite',
  lookAtRows: 'Look at what changes along each row.',
  seeScore: 'See score',
  next: 'Next ▶',
  levelReached: 'Level reached',
  topics: {
    steps: 'equal steps', times: 'doubling and tripling', alternate: 'alternating steps', squares: 'square numbers',
    growing: 'growing gaps', sumOfTwo: 'adding the two before', doublePlusOne: 'double plus one',
    woven: 'two sequences woven together', triangle: 'triangle numbers', primes: 'prime numbers',
    multiplyAdd: 'multiply-then-add', cubes: 'cube numbers', grid: 'shape grids',
  } as Record<string, string>,
};

const es: typeof en = {
  rules: esRules,
  level: (n) => `Nivel ${n}`,
  streak: (n) => `Racha ${n}`,
  lives: (n) => `Vidas ${n}`,
  status: (level, lives) => `Nivel ${level} · Vidas ${lives}`,
  whatNext: '¿Qué número sigue?',
  whichPiece: '¿Qué pieza completa la cuadrícula?',
  correct: (p) => `¡Correcto! +${p}`,
  outOfLives: 'Sin vidas',
  notQuite: 'Casi',
  lookAtRows: 'Fíjate en qué cambia a lo largo de cada fila.',
  seeScore: 'Ver puntuación',
  next: 'Siguiente ▶',
  levelReached: 'Nivel alcanzado',
  topics: {
    steps: 'los saltos iguales', times: 'dobles y triples', alternate: 'los saltos alternos', squares: 'los números cuadrados',
    growing: 'los saltos que crecen', sumOfTwo: 'sumar los dos anteriores', doublePlusOne: 'el doble más uno',
    woven: 'las series entrelazadas', triangle: 'los números triangulares', primes: 'los números primos',
    multiplyAdd: 'multiplicar y sumar', cubes: 'los números cúbicos', grid: 'las cuadrículas de figuras',
  },
};

export const STRINGS = { en, es };
