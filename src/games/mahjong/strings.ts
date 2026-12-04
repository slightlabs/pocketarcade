const en = {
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
  status: (n, combo) => `Quedan ${n} parejas${combo > 1 ? ` · Combo ×${combo}` : ''}`,
  noPairs: 'No quedan parejas: toca Mezclar',
  noMoves: 'No quedan movimientos',
  pairs: (n) => `Parejas ${n}`,
  undo: '↶ Deshacer',
  hint: '✷ Pista',
  shuffle: (n) => `⇄ Mezclar ${n}`,
  cleared: '¡Despejado!',
};

export const STRINGS = { en, es };
