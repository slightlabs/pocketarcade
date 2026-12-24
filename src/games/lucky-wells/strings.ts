const en = {
  title: 'LUCKY WELLS',
  tagline: 'Try something new, or stick with what works?',
  tips: {
    0: 'Each bucket you lower may bring up a coin. Some wells are luckier than others. Try them, then spend most of your buckets on the best. You are judged on the wells you choose, not on luck.',
    3: 'Three wells now. One dry bucket doesn’t make a bad well.',
    12: 'On some levels the rain moves once, and then the wells change. If a good well dries up, look around again.',
    15: 'Some wells pay two or three coins at a time, but maybe less often.',
  } as Record<number, string>,
  buckets: (n: number) => `🪣 ${n}`,
  coins: (n: number) => `🪙 ${n}`,
  rain: '🌦 The rain may move',
  tally: (hits: number, n: number) => (n ? `${hits} of ${n}` : 'not tried'),
  why: (pct: number) => `Your choices were ${pct}% as good as always knowing the best well.`,
};
const es: typeof en = {
  title: 'LUCKY WELLS',
  tagline: '¿Probar algo nuevo o seguir con lo que funciona?',
  tips: {
    0: 'Cada cubo que bajas puede traer una moneda. Unos pozos tienen más suerte que otros. Pruébalos y gasta casi todos los cubos en el mejor. Cuentan los pozos que eliges, no la suerte.',
    3: 'Ahora tres pozos. Un cubo vacío no hace malo a un pozo.',
    12: 'En algunos niveles la lluvia se mueve una vez y los pozos cambian. Si un pozo bueno se seca, vuelve a probar.',
    15: 'Algunos pozos dan dos o tres monedas de golpe, pero quizá menos a menudo.',
  },
  buckets: (n) => `🪣 ${n}`,
  coins: (n) => `🪙 ${n}`,
  rain: '🌦 La lluvia puede moverse',
  tally: (hits, n) => (n ? `${hits} de ${n}` : 'sin probar'),
  why: (pct) => `Tus elecciones valieron un ${pct}% de elegir siempre el mejor pozo.`,
};
// Chinese
const zh: typeof en = {
  title: '幸运井',
  tagline: '试试新的，还是守住好用的？',
  tips: {
    0: '每放下一只水桶都可能捞起一枚金币。有的井更幸运。先都试试，再把大部分水桶用在最好的井上。评分看你选的井，而不是运气。',
    3: '现在有三口井。空一桶不代表是坏井。',
    12: '有些关卡中雨云会移动一次，井也随之改变。如果好井不出金币了，就再找找看。',
    15: '有些井一次给两三枚金币，但可能更少见。',
  },
  buckets: (n) => `🪣 ${n}`,
  coins: (n) => `🪙 ${n}`,
  rain: '🌦 雨云可能会移动',
  tally: (hits, n) => (n ? `${hits}/${n}` : '还没试'),
  why: (pct) => `你的选择达到了始终选中最佳井的 ${pct}%。`,
};

export const STRINGS = { en, es, zh };
