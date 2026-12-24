const en = {
  title: 'BLOCKWRIGHT',
  tagline: 'Stack blocks to match the shadows, with as few as you can.',
  tips: {
    0: 'Tap the plan to raise a tower. The tallest tower in each column throws the back-wall shadow; the tallest in each row throws the side one. Every white square needs a block.',
    11: 'No top view now: you choose which squares to use. One tower can fill a column and a row together.',
    15: 'Hatched squares are soft ground: nothing can stand there.',
  } as Record<number, string>,
  blocks: (n: number, par: number) => `Blocks: ${n} · 3★ with ${par}`,
  done: 'Done ✓',
  fit: 'The shadows match!',
  why: (par: number, n: number) => (n <= par ? `${n} blocks is the fewest possible.` : `You used ${n}. It can be done with ${par}: let one tower fill a column and a row of the same height.`),
};
const es: typeof en = {
  title: 'BLOCKWRIGHT',
  tagline: 'Apila bloques para igualar las sombras, con los menos posibles.',
  tips: {
    0: 'Toca el plano para subir una torre. La más alta de cada columna da la sombra del fondo; la más alta de cada fila, la del lado. Cada casilla blanca necesita un bloque.',
    11: 'Ya no hay vista superior: tú eliges las casillas. Una torre puede servir a una columna y a una fila a la vez.',
    15: 'Las casillas rayadas son suelo blando: ahí no se puede construir.',
  },
  blocks: (n, par) => `Bloques: ${n} · 3★ con ${par}`,
  done: 'Listo ✓',
  fit: '¡Las sombras coinciden!',
  why: (par, n) => (n <= par ? `${n} bloques es lo mínimo posible.` : `Usaste ${n}. Se puede con ${par}: una torre puede servir a una columna y a una fila de la misma altura.`),
};
// Chinese
const zh: typeof en = {
  title: '积木投影',
  tagline: '用最少的积木堆出相符的影子。',
  tips: {
    0: '点平面图升高塔。每列最高的塔在后墙投影，每行最高的塔在侧墙投影。每个白格都需要有积木。',
    11: '现在没有俯视图了：由你决定用哪些格子。一座塔可以同时满足一列和一行。',
    15: '斜线格是软地：上面什么都不能放。',
  },
  blocks: (n, par) => `积木：${n} · 用 ${par} 块得 3★`,
  done: '完成 ✓',
  fit: '影子吻合！',
  why: (par, n) => (n <= par ? `${n} 块已是最少。` : `你用了 ${n} 块，其实 ${par} 块就够：让一座塔同时满足等高的一列和一行。`),
};

export const STRINGS = { en, es, zh };
