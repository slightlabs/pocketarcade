import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Empareja fichas libres iguales para despejar la pila. Todas las partidas tienen solución.',
  controls: { touch: 'Toca dos fichas libres iguales', keyboard: '← → eligen una ficha libre, Espacio la marca, ↑ pista, ↓ deshace, 0 mezcla' },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: '72 fichas' },
    normal: { hint: '108 fichas' },
    hard: { hint: '136 fichas' },
  },
};

export default es;
