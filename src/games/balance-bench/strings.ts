/** Sentence builders for the worked steps (logic.ts calls these). Shapes are indexed like SHAPE_NAMES. */
const EN_NAMES = ['triangle', 'circle', 'square', 'star'];
const enShapes = (d: number[]) =>
  d.map((n, i) => (n === 1 ? EN_NAMES[i] : n ? `${n} ${EN_NAMES[i]}s` : '')).filter(Boolean).join(' and ');
const enSome = (i: number, n: number) => (n === 1 ? `a ${EN_NAMES[i]}` : `${n} ${EN_NAMES[i]}s`);

const enSteps = {
  name: (i: number) => EN_NAMES[i]!,
  /** "a triangle", "2 triangles" */
  some: enSome,
  scale: (n: number) => `scale ${n}`,
  lastResult: 'that last result',
  alone: (i: number, rhs: string, w: number) => `A ${EN_NAMES[i]} balances ${rhs}, so it weighs ${w}.`,
  equation: (lhs: string, rhs: string, i: number, n: number, w: number) =>
    `${lhs} = ${rhs}: ${n === 1 ? `a ${EN_NAMES[i]} weighs ${w}` : `${n} ${EN_NAMES[i]}s weigh ${n * w}, so one weighs ${w}`}.`,
  compare: (a: string, b: string, d: number[], v: number) => {
    const items = d.reduce((x, y) => x + y, 0);
    const one = d.findIndex((n) => n === 1);
    const so = items === 1 ? `so a ${EN_NAMES[one]} weighs ${v}` : `so ${d.map((n, i) => (n ? enSome(i, n) : '')).filter(Boolean).join(' + ')} = ${v}`;
    return `Compare ${a} with ${b}: the extra ${enShapes(d)} on ${a} make${items === 1 ? 's' : ''} up a difference of ${v}, ${so}.`;
  },
};

const ES_NAMES = ['triángulo', 'círculo', 'cuadrado', 'estrella'];
const ES_FEMININE = [false, false, false, true];
const esSome = (i: number, n: number) => (n === 1 ? `${ES_FEMININE[i] ? 'una' : 'un'} ${ES_NAMES[i]}` : `${n} ${ES_NAMES[i]}s`);
const capital = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

const esSteps: typeof enSteps = {
  name: (i) => ES_NAMES[i]!,
  some: esSome,
  scale: (n) => `la balanza ${n}`,
  lastResult: 'el resultado anterior',
  alone: (i, rhs, w) => `${capital(esSome(i, 1))} equilibra ${rhs}, así que pesa ${w}.`,
  equation: (lhs, rhs, i, n, w) =>
    `${lhs} = ${rhs}: ${n === 1 ? `${esSome(i, 1)} pesa ${w}` : `${esSome(i, n)} pesan ${n * w}, así que ${ES_FEMININE[i] ? 'una' : 'uno'} pesa ${w}`}.`,
  compare: (a, b, d, v) => {
    const items = d.reduce((x, y) => x + y, 0);
    const extra = d.map((n, i) => (n ? esSome(i, n) : '')).filter(Boolean).join(' y ');
    const so = items === 1 ? `así que ${extra} pesa ${v}` : `así que ${d.map((n, i) => (n ? esSome(i, n) : '')).filter(Boolean).join(' + ')} = ${v}`;
    return `Compara ${a} con ${b}: lo que ${a} tiene de más (${extra}) pesa ${v}, ${so}.`;
  },
};

export type StepWords = typeof enSteps;

const en = {
  steps: enSteps,
  puzzle: (n: number, of: number) => `Puzzle ${n} of ${of}`,
  allBalance: 'Every scale balances',
  fillAll: 'Give every shape a weight first',
  notRight: (n: number) => `${n} not right yet: the ✗ ones`,
  hint: 'Pick a shape, then its weight (1–9), then Check',
  check: 'Check',
  balanced: 'Balanced!',
  points: (p: number, wrong: number) => `+${p} points${wrong ? ` (${wrong} wrong check${wrong > 1 ? 's' : ''})` : ''}`,
  howTo: 'How to work it out:',
  compareHint: 'Compare two scales that share shapes: the difference between them is what they don’t share.',
  weights: (list: string) => `The weights: ${list}.`,
  nextPuzzle: 'Next puzzle',
  finish: 'Finish',
  pointsLabel: 'Points',
  firstTime: (now: number, of: number, rate: number | null) =>
    `Solved with no wrong check: ${now} of ${of}${rate === null ? '' : ` (lately ${Math.round(rate * 100)}%)`}.`,
};

const es: typeof en = {
  steps: esSteps,
  puzzle: (n, of) => `Puzle ${n} de ${of}`,
  allBalance: 'Todas en equilibrio',
  fillAll: 'Primero da un peso a cada figura',
  notRight: (n) => `${n} sin acertar: las marcadas con ✗`,
  hint: 'Elige una figura, su peso (1–9) y Comprobar',
  check: 'Comprobar',
  balanced: '¡Equilibrado!',
  points: (p, wrong) => `+${p} puntos${wrong ? ` (${wrong} ${wrong > 1 ? 'fallos' : 'fallo'})` : ''}`,
  howTo: 'Cómo resolverlo:',
  compareHint: 'Compara dos balanzas con figuras en común: la diferencia entre ellas es lo que no comparten.',
  weights: (list) => `Los pesos: ${list}.`,
  nextPuzzle: 'Siguiente puzle',
  finish: 'Terminar',
  pointsLabel: 'Puntos',
  firstTime: (now, of, rate) =>
    `Resueltos sin ningún fallo: ${now} de ${of}${rate === null ? '' : ` (últimamente, ${Math.round(rate * 100)} %)`}.`,
};

// Chinese
const ZH_NAMES = ['三角形', '圆形', '正方形', '星形'];
const zhSome = (i: number, n: number) => `${n} 个${ZH_NAMES[i]}`;

const zhSteps: typeof enSteps = {
  name: (i) => ZH_NAMES[i]!,
  some: zhSome,
  scale: (n) => `天平 ${n}`,
  lastResult: '上一步的结果',
  alone: (i, rhs, w) => `1 个${ZH_NAMES[i]}与 ${rhs} 平衡，所以它重 ${w}。`,
  equation: (lhs, rhs, i, n, w) => `${lhs} = ${rhs}：${n === 1 ? `1 个${ZH_NAMES[i]}重 ${w}` : `${zhSome(i, n)}共重 ${n * w}，所以每个重 ${w}`}。`,
  compare: (a, b, d, v) => {
    const items = d.reduce((x, y) => x + y, 0);
    const list = d.map((n, i) => (n ? zhSome(i, n) : '')).filter(Boolean);
    const so = items === 1 ? `所以 ${list[0]}重 ${v}` : `所以 ${list.join(' + ')} = ${v}`;
    return `比较${a}和${b}：${a}多出的 ${list.join('和 ')}正好相差 ${v}，${so}。`;
  },
};

const zh: typeof en = {
  steps: zhSteps,
  puzzle: (n, of) => `第 ${n}/${of} 题`,
  allBalance: '每架天平都是平衡的',
  fillAll: '请先给每个图形设定重量',
  notRight: (n) => `还有 ${n} 个不对：标 ✗ 的`,
  hint: '选图形，再选重量（1–9），然后点“检查”',
  check: '检查',
  balanced: '平衡了！',
  points: (p, wrong) => `+${p} 分${wrong ? `（检查错 ${wrong} 次）` : ''}`,
  howTo: '解题方法：',
  compareHint: '比较两架有相同图形的天平：它们的差就是不相同的那部分。',
  weights: (list) => `重量：${list}。`,
  nextPuzzle: '下一题',
  finish: '结束',
  pointsLabel: '分数',
  firstTime: (now, of, rate) => `一次检查就对：${now}/${of}${rate === null ? '' : `（近期 ${Math.round(rate * 100)}%）`}。`,
};

export const STRINGS = { en, es, zh };
