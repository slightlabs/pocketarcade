import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Rellena la cuadrícula para que cada fila, columna y caja tenga del 1 al 9. Un puzle nuevo en cada partida.',
  controls: { touch: 'Toca una casilla y luego un número', keyboard: 'Flechas para moverte, 1–9 rellenan, 0 o Retroceso borran, Espacio activa las notas' },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: '40 pistas al empezar' },
    normal: { hint: '32 pistas' },
    hard: { hint: '26 pistas' },
  },
};

export default es;
