import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Calcula el momento del salto y pasa de órbita en órbita.',
  controls: { touch: 'Toca en cualquier sitio para lanzarte', keyboard: 'Espacio o ↑ para lanzarte' },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: 'Órbitas más grandes, giro más lento' },
    normal: { hint: 'Los huecos crecen al subir' },
    hard: { hint: 'Órbitas justas, giro rápido' },
  },
};

export default es;
