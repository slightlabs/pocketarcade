import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Tile Fuse en 3D: desliza un cubo de fichas en seis direcciones y fusiona los niveles iguales.',
  controls: {
    touch: 'Desliza arriba, abajo o por las diagonales del cubo, o toca las seis flechas',
    keyboard: '↑ ↓ cambian de capa · ← → y Q E deslizan por las diagonales (o 7 8 9 / 1 2 3)',
  },
  scoreLabel: 'puntos',
  variantsLabel: 'Cubo',
  choices: {
    '3': { hint: '27 casillas, tres capas' },
    '4': { hint: '64 casillas, una larga subida' },
  },
};

export default es;
