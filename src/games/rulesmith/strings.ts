import type { Attr, Rule } from './logic';

const en = {
  title: 'RULESMITH',
  tagline: 'A secret rule lights the lamp. Test figures to find it.',
  tips: {
    0: 'The lamp turns green when a figure obeys a secret rule. Change the figure, press Test, and work out the rule. Then sort six new figures to prove it.',
    4: 'Rules can now say what is NOT allowed, or count the dots.',
    9: 'Now two things must both be true. Change one feature at a time.',
    14: 'Now one thing or another will do. Try figures you expect to fail.',
    18: 'Figures are now rows. The rule may compare the pieces.',
  } as Record<number, string>,
  tests: (n: number, par: number) => `Tests: ${n} · 3★ up to ${par}`,
  test: 'Test',
  ready: 'I know the rule ▶',
  again: 'Already tested',
  full: 'No tests left: time to sort',
  sort: 'Which obey the rule? Tap each to mark it.',
  back: '◀ Test more',
  submit: 'Check my answers',
  attr: { shape: 'Shape', fill: 'Fill', dots: 'Dots' } as Record<Attr, string>,
  hint: (a: string) => `Look at: ${a}`,
  parts: 'how the pieces compare',
  why: (r: string) => `The rule: ${r}.`,
  rule,
};
const SH = ['a circle', 'a triangle', 'a square', 'a star'];
const SHP = ['circle', 'triangle', 'square', 'star'];
const FI = ['solid', 'striped', 'hollow'];
const what = (a: Attr, v: number) => (a === 'shape' ? SH[v]! : a === 'fill' ? FI[v]! : v === 1 ? '1 dot' : `${v} dots`);
function rule(r: Rule): string {
  switch (r.k) {
    case 'is': return r.a === 'dots' ? `it has ${what(r.a, r.v)}` : `it is ${what(r.a, r.v)}`;
    case 'not': return `it is not ${what(r.a, r.v)}`;
    case 'min': return `it has ${r.v} or more dots`;
    case 'max': return `it has ${r.v} or fewer dots`;
    case 'even': return 'it has an even number of dots';
    case 'odd': return 'it has an odd number of dots';
    case 'and': return `${rule(r.l)} and ${rule(r.r)}`;
    case 'or': return `${rule(r.l)} or ${rule(r.r)} (or both)`;
    case 'xor': return `${rule(r.l)} or ${rule(r.r)}, but not both`;
    case 'any': return r.a === 'shape' ? `there is at least one ${SHP[r.v]}` : `at least one is ${FI[r.v]}`;
    case 'none': return r.a === 'shape' ? `there is no ${SHP[r.v]}` : `none is ${FI[r.v]}`;
    case 'one': return r.a === 'shape' ? `there is exactly one ${SHP[r.v]}` : `exactly one is ${FI[r.v]}`;
    case 'same': return `all have the same ${noun[r.a]}`;
    case 'differ': return `all have a different ${noun[r.a]}`;
    case 'ends': return `the two ends have the same ${noun[r.a]}`;
    case 'neighbours': return `neighbours never share the same ${noun[r.a]}`;
    case 'sumEven': return 'the dots add up to an even number';
    case 'sumOdd': return 'the dots add up to an odd number';
    case 'rising': return 'the dots go up from left to right';
    case 'falling': return 'the dots go down from left to right';
    case 'midMost': return 'the middle has the most dots';
    case 'sumMin': return `there are ${r.v} or more dots in all`;
    case 'sumMax': return `there are ${r.v} or fewer dots in all`;
  }
}
const noun: Record<Attr, string> = { shape: 'shape', fill: 'fill', dots: 'number of dots' };

const ES_SH = ['un círculo', 'un triángulo', 'un cuadrado', 'una estrella'];
const ES_NSH = ['ningún círculo', 'ningún triángulo', 'ningún cuadrado', 'ninguna estrella'];
const ES_FI = ['de relleno liso', 'de rayas', 'de relleno vacío'];
const esNoun: Record<Attr, string> = { shape: 'la misma forma', fill: 'el mismo relleno', dots: 'el mismo número de puntos' };
const esDiff: Record<Attr, string> = { shape: 'formas distintas', fill: 'rellenos distintos', dots: 'números de puntos distintos' };
function regla(r: Rule): string {
  switch (r.k) {
    case 'is': return r.a === 'dots' ? `tiene ${r.v} ${r.v === 1 ? 'punto' : 'puntos'}` : `es ${r.a === 'shape' ? ES_SH[r.v] : ES_FI[r.v]}`;
    case 'not': return `no es ${r.a === 'shape' ? ES_SH[r.v] : ES_FI[r.v]}`;
    case 'min': return `tiene ${r.v} puntos o más`;
    case 'max': return `tiene ${r.v} puntos o menos`;
    case 'even': return 'tiene un número par de puntos';
    case 'odd': return 'tiene un número impar de puntos';
    case 'and': return `${regla(r.l)} y ${regla(r.r)}`;
    case 'or': return `${regla(r.l)} o ${regla(r.r)} (o ambas)`;
    case 'xor': return `${regla(r.l)} o ${regla(r.r)}, pero no ambas`;
    case 'any': return r.a === 'shape' ? `hay al menos ${ES_SH[r.v]}` : `al menos una pieza es ${ES_FI[r.v]}`;
    case 'none': return r.a === 'shape' ? `no hay ${ES_NSH[r.v]}` : `ninguna pieza es ${ES_FI[r.v]}`;
    case 'one': return r.a === 'shape' ? `hay exactamente ${ES_SH[r.v]}` : `exactamente una pieza es ${ES_FI[r.v]}`;
    case 'same': return `todas tienen ${esNoun[r.a]}`;
    case 'differ': return `todas tienen ${esDiff[r.a]}`;
    case 'ends': return `los dos extremos tienen ${esNoun[r.a]}`;
    case 'neighbours': return `las vecinas nunca tienen ${esNoun[r.a]}`;
    case 'sumEven': return 'los puntos suman un número par';
    case 'sumOdd': return 'los puntos suman un número impar';
    case 'rising': return 'los puntos aumentan de izquierda a derecha';
    case 'falling': return 'los puntos bajan de izquierda a derecha';
    case 'midMost': return 'la del medio tiene más puntos';
    case 'sumMin': return `hay ${r.v} puntos o más en total`;
    case 'sumMax': return `hay ${r.v} puntos o menos en total`;
  }
}
const es: typeof en = {
  title: 'RULESMITH',
  tagline: 'Una regla secreta enciende la lámpara. Prueba figuras y descúbrela.',
  tips: {
    0: 'La lámpara se pone verde si la figura cumple una regla secreta. Cambia la figura, pulsa Probar y descubre la regla. Luego clasifica seis figuras nuevas.',
    4: 'Ahora la regla puede decir lo que NO vale, o contar los puntos.',
    9: 'Ahora deben cumplirse dos cosas a la vez. Cambia un rasgo cada vez.',
    14: 'Ahora basta con una cosa u otra. Prueba figuras que creas que fallarán.',
    18: 'Ahora las figuras son filas. La regla puede comparar las piezas.',
  },
  tests: (n, par) => `Pruebas: ${n} · 3★ hasta ${par}`,
  test: 'Probar',
  ready: 'Sé la regla ▶',
  again: 'Ya probada',
  full: 'Sin pruebas: toca clasificar',
  sort: '¿Cuáles cumplen la regla? Tócalas para marcarlas.',
  back: '◀ Probar más',
  submit: 'Comprobar',
  attr: { shape: 'Forma', fill: 'Relleno', dots: 'Puntos' },
  hint: (a) => `Fíjate en: ${a}`,
  parts: 'cómo se comparan las piezas',
  why: (r) => `La regla: ${r}.`,
  rule: regla,
};
// Chinese
const ZH_SH = ['圆形', '三角形', '正方形', '星形'];
const ZH_FI = ['实心', '条纹', '空心'];
const zhNoun: Record<Attr, string> = { shape: '形状', fill: '填充', dots: '点数' };
const zhValue = (a: Attr, v: number) => (a === 'shape' ? ZH_SH[v]! : a === 'fill' ? `${ZH_FI[v]}的` : `${v} 个点`);
function guize(r: Rule): string {
  switch (r.k) {
    case 'is': return r.a === 'dots' ? `有 ${r.v} 个点` : `是${zhValue(r.a, r.v)}`;
    case 'not': return r.a === 'dots' ? `不是 ${r.v} 个点` : `不是${zhValue(r.a, r.v)}`;
    case 'min': return `有 ${r.v} 个或更多的点`;
    case 'max': return `有 ${r.v} 个或更少的点`;
    case 'even': return '点数是双数';
    case 'odd': return '点数是单数';
    case 'and': return `${guize(r.l)}，并且${guize(r.r)}`;
    case 'or': return `${guize(r.l)}，或者${guize(r.r)}（两者都满足也行）`;
    case 'xor': return `${guize(r.l)}，或者${guize(r.r)}，但不能两者都满足`;
    case 'any': return `至少有一个是${zhValue(r.a, r.v)}`;
    case 'none': return `没有一个是${zhValue(r.a, r.v)}`;
    case 'one': return `正好有一个是${zhValue(r.a, r.v)}`;
    case 'same': return `所有图形的${zhNoun[r.a]}都相同`;
    case 'differ': return `所有图形的${zhNoun[r.a]}都不同`;
    case 'ends': return `两端的${zhNoun[r.a]}相同`;
    case 'neighbours': return `相邻图形的${zhNoun[r.a]}都不相同`;
    case 'sumEven': return '点数总和是双数';
    case 'sumOdd': return '点数总和是单数';
    case 'rising': return '点数从左到右递增';
    case 'falling': return '点数从左到右递减';
    case 'midMost': return '中间的点最多';
    case 'sumMin': return `点数总和不少于 ${r.v}`;
    case 'sumMax': return `点数总和不多于 ${r.v}`;
  }
}

const zh: typeof en = {
  title: '规则工匠',
  tagline: '一条秘密规则会点亮灯。用图形来试出它。',
  tips: {
    0: '图形符合秘密规则时，灯会变绿。改变图形，点“测试”，推断规则。然后把六个新图形分类来证明。',
    4: '规则现在可能说“不能”是什么，或者数点数。',
    9: '现在必须同时满足两个条件。一次只改一个特征。',
    14: '现在满足其中一个条件即可。试试你认为会失败的图形。',
    18: '图形现在排成一行，规则可能会比较它们。',
  },
  tests: (n, par) => `测试：${n} · ${par} 次内得 3★`,
  test: '测试',
  ready: '我知道规则了 ▶',
  again: '已经测试过',
  full: '测试次数用完：来分类吧',
  sort: '哪些符合规则？点击标记。',
  back: '◀ 继续测试',
  submit: '检查答案',
  attr: { shape: '形状', fill: '填充', dots: '点数' },
  hint: (a) => `注意：${a}`,
  parts: '各个图形之间的关系',
  why: (r) => `规则：${r}。`,
  rule: guize,
};

export const STRINGS = { en, es, zh };
