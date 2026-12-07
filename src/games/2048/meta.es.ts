import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'El clásico puzle de números. Desliza el tablero, une fichas iguales y construye la ficha 2048. Tableros más grandes para más puntos.',
  controls: { touch: 'Desliza o usa las flechas · toca Deshacer para volver atrás', keyboard: 'Flechas o WASD · Retroceso o 0 deshace' },
  scoreLabel: 'puntos',
  variantsLabel: 'Tablero',
  choices: {
    '4': { hint: 'El tablero clásico' },
    '5': { hint: 'Más espacio para planear' },
    '6': { hint: 'El tablero grande, más puntos' },
  },
};

export default es;
