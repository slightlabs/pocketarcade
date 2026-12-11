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
export const STRINGS = { en, es };
