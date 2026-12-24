import type { Rule } from './logic';

const en = {
  title: 'NUMBER SORTERS',
  tagline: 'Which hoop does it go in?',
  tips: {
    0: 'Does the number fit the hoop? If it does, tap the hoop. If not, tap outside.',
    4: 'Sometimes the hoop has a secret rule. Look at the numbers inside it and outside it, and choose the rule.',
    6: 'Two hoops! Where they cross, a number must fit both.',
    8: 'New rules: more times tables, and how a number ends.',
  } as Record<number, string>,
  rule(r: Rule): string {
    if (r.kind === 'odd') return 'odd';
    if (r.kind === 'even') return 'even';
    if (r.kind === 'over') return `more than ${r.n}`;
    if (r.kind === 'under') return `less than ${r.n}`;
    if (r.kind === 'ends') return `ends in ${r.n}`;
    return `${r.n} times table`;
  },
  is(v: number, r: Rule, yes: boolean): string {
    if (r.kind === 'ends') return `${v} ${yes ? 'ends' : 'doesn’t end'} in ${r.n}`;
    if (r.kind === 'times') return `${v} ${yes ? 'is' : 'isn’t'} in the ${r.n} times table`;
    return `${v} ${yes ? 'is' : 'isn’t'} ${this.rule(r)}`;
  },
  out: 'Outside',
  guess: 'What’s the secret rule?',
  misfit: (v: number) => `Look at ${v} again`,
};
const es: typeof en = {
  title: 'NUMBER SORTERS',
  tagline: '¿En qué aro va?',
  tips: {
    0: '¿El número cumple la regla del aro? Si la cumple, toca el aro. Si no, toca Fuera.',
    4: 'A veces el aro tiene una regla secreta. Mira los números de dentro y de fuera y elige la regla.',
    6: '¡Dos aros! Donde se cruzan, el número debe cumplir las dos reglas.',
    8: 'Reglas nuevas: más tablas y cómo termina el número.',
  },
  rule(r) {
    if (r.kind === 'odd') return 'impar';
    if (r.kind === 'even') return 'par';
    if (r.kind === 'over') return `mayor que ${r.n}`;
    if (r.kind === 'under') return `menor que ${r.n}`;
    if (r.kind === 'ends') return `acaba en ${r.n}`;
    return `tabla del ${r.n}`;
  },
  is(v, r, yes) {
    if (r.kind === 'ends') return `${v} ${yes ? '' : 'no '}acaba en ${r.n}`;
    if (r.kind === 'times') return `${v} ${yes ? '' : 'no '}está en la tabla del ${r.n}`;
    return `${v} ${yes ? '' : 'no '}es ${this.rule(r)}`;
  },
  out: 'Fuera',
  guess: '¿Cuál es la regla secreta?',
  misfit: (v) => `Mira otra vez el ${v}`,
};
// Chinese
const zh: typeof en = {
  title: '数字分类',
  tagline: '它该放进哪个圈？',
  tips: {
    0: '这个数字符合圈的规则吗？符合就点圈，不符合就点外面。',
    4: '有时圈的规则是秘密。看看圈里和圈外的数字，选出规则。',
    6: '两个圈！它们重叠的地方，数字必须同时符合两条规则。',
    8: '新规则：更多乘法表，还有数字的末位。',
  },
  rule(r) {
    if (r.kind === 'odd') return '单数';
    if (r.kind === 'even') return '双数';
    if (r.kind === 'over') return `大于 ${r.n}`;
    if (r.kind === 'under') return `小于 ${r.n}`;
    if (r.kind === 'ends') return `末位是 ${r.n}`;
    return `${r.n} 的倍数`;
  },
  is(v, r, yes) {
    if (r.kind === 'ends') return `${v} 的末位${yes ? '是' : '不是'} ${r.n}`;
    if (r.kind === 'over' || r.kind === 'under') return `${v} ${yes ? '' : '不'}${this.rule(r)}`;
    return `${v} ${yes ? '是' : '不是'}${this.rule(r)}`;
  },
  out: '外面',
  guess: '秘密规则是什么？',
  misfit: (v) => `再看看 ${v}`,
};

export const STRINGS = { en, es, zh };
