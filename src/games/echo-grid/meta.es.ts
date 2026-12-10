import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Mira cómo se ilumina un camino y repítelo de memoria. Un paso más cada ronda. Recorre quince Cartas estelares con rondas al revés, rondas espejo y destellos rojos que debes ignorar, ganando estrellas por pocos fallos, o juega al Clásico para ver hasta dónde llegas.',
  controls: { touch: 'Mira y luego toca las casillas en el mismo orden', keyboard: 'Flechas para moverte · Espacio toca una casilla' },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: 'Cuadrícula de 3×3, caminos más lentos' },
    normal: { hint: 'Cuadrícula de 4×4' },
    hard: { hint: 'Más rápido, y cada tercera ronda al revés' },
  },
};

export default es;
