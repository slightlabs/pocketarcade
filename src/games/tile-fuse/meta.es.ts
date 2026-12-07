import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Desliza el tablero, fusiona fichas iguales y sube de nivel. Llega a la ficha meta y sigue jugando.',
  controls: { touch: 'Desliza o usa las flechas · toca Deshacer para volver atrás', keyboard: 'Flechas o WASD · Retroceso o 0 deshace' },
  scoreLabel: 'puntos',
  variantsLabel: 'Tablero',
  choices: {
    '4': { hint: 'Tablero justo, ficha meta 11' },
    '5': { hint: 'El tablero clásico, ficha meta 12' },
    '6': { hint: 'Amplio y tranquilo, ficha meta 13' },
  },
};

export default es;
