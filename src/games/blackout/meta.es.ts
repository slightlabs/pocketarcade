import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  title: 'Apagón',
  description: 'Tocar una luz la cambia a ella y a sus vecinas. Apaga todo el tablero en el menor número de movimientos.',
  controls: { touch: 'Toca una luz para cambiarla junto con sus vecinas', keyboard: 'Flechas para moverte, Espacio cambia, 1 pista, 2 reinicia' },
  scoreLabel: 'puntos',
  choices: { easy: { hint: 'Tablero de 4×4' }, normal: { hint: 'Tablero de 5×5' }, hard: { hint: 'Tablero de 6×6' } },
};

export default es;
