const en = {
  title: 'TRIAD',
  tagline: 'All the same, or all different.',
  tips: {
    0: 'Find three cards that match: all three the same colour or all three different, and all the same shape or all different. If two agree and the third doesn’t, it’s no triad.',
    4: 'Now you make the card. Two are shown: choose the third so that colour, shape and number are each all alike or all different.',
    5: 'The number of shapes counts now as well.',
    15: 'Four features now: the filling counts too.',
  } as Record<number, string>,
  find: (n: number) => (n === 1 ? '1 triad to find' : `${n} triads to find`),
  make: (n: number, of: number) => `Make the third card (${n} of ${of})`,
  check: 'That’s it ✓',
  found: 'Found that one already',
  no: 'Not a triad',
  left: (n: number) => `♥ ${n}`,
  why: 'Every triad found.',
  whyMake: 'Every card was right.',
  lost: 'A triad you missed is marked.',
  lostMake: 'The right card is shown.',
};
const es: typeof en = {
  title: 'TRIAD',
  tagline: 'Todo igual o todo distinto.',
  tips: {
    0: 'Busca tres cartas que combinen: las tres del mismo color o de tres distintos, y las tres de la misma forma o de tres distintas. Si dos coinciden y la otra no, no es un trío.',
    4: 'Ahora creas tú la carta. Se ven dos: elige la tercera para que color, forma y número sean todos iguales o todos distintos.',
    5: 'Ahora también cuenta el número de figuras.',
    15: 'Cuatro rasgos: también cuenta el relleno.',
  },
  find: (n) => (n === 1 ? 'Falta 1 trío' : `Faltan ${n} tríos`),
  make: (n, of) => `Crea la tercera carta (${n} de ${of})`,
  check: 'Esa es ✓',
  found: 'Ese ya lo tienes',
  no: 'No es un trío',
  left: (n) => `♥ ${n}`,
  why: 'Encontraste todos los tríos.',
  whyMake: 'Todas las cartas bien.',
  lost: 'Se marca un trío que faltaba.',
  lostMake: 'Se muestra la carta correcta.',
};
// Chinese
const zh: typeof en = {
  title: '三张成组',
  tagline: '要么全同，要么全不同。',
  tips: {
    0: '找出三张成组的牌：颜色全部相同或全部不同，形状也全部相同或全部不同。如果两张一样而第三张不同，就不成组。',
    4: '现在由你来凑牌。已给出两张：选第三张，让颜色、形状和数量各自全同或全不同。',
    5: '现在图形的数量也要算。',
    15: '现在有四种特征：填充也算。',
  },
  find: (n) => `还要找 ${n} 组`,
  make: (n, of) => `凑出第三张牌（${n}/${of}）`,
  check: '就是它 ✓',
  found: '这组已经找到了',
  no: '不成组',
  left: (n) => `♥ ${n}`,
  why: '所有组都找到了。',
  whyMake: '每张牌都对了。',
  lost: '已标出你漏掉的一组。',
  lostMake: '已显示正确的牌。',
};

export const STRINGS = { en, es, zh };
