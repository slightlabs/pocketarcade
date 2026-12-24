const en = {
  chained: (n: number) => `Combo ×${n}`,
  status: (n: number, combo: number) => `Pairs left ${n}${combo > 1 ? ` · Combo ×${combo}` : ''}`,
  noPairs: 'No pairs left: tap Shuffle',
  noMoves: 'No moves left',
  pairs: (n: number) => `Pairs ${n}`,
  undo: '↶ Undo',
  hint: '✷ Hint',
  shuffle: (n: number) => `⇄ Shuffle ${n}`,
  cleared: 'Cleared!',
};

const es: typeof en = {
  chained: (n) => `Combo ×${n}`,
  status: (n, combo) => `Quedan ${n} parejas${combo > 1 ? ` · Combo ×${combo}` : ''}`,
  noPairs: 'No quedan parejas: toca Mezclar',
  noMoves: 'No quedan movimientos',
  pairs: (n) => `Parejas ${n}`,
  undo: '↶ Deshacer',
  hint: '✷ Pista',
  shuffle: (n) => `⇄ Mezclar ${n}`,
  cleared: '¡Despejado!',
};

// Chinese
const zh: typeof en = {
  chained: (n) => `连击 ×${n}`,
  status: (n, combo) => `剩余 ${n} 对${combo > 1 ? ` · 连击 ×${combo}` : ''}`,
  noPairs: '没有可配的对子：点“洗牌”',
  noMoves: '无路可走了',
  pairs: (n) => `${n} 对`,
  undo: '↶ 撤销',
  hint: '✷ 提示',
  shuffle: (n) => `⇄ 洗牌 ${n}`,
  cleared: '全部清空！',
};

export const STRINGS = { en, es, zh };
