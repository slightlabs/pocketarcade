import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'El clásico juego de cartas. Construye los cuatro palos del As al Rey.',
  controls: { touch: 'Toca una carta para moverla, o arrástrala. Toca el mazo para robar', keyboard: '← → eligen un montón, Espacio lo mueve, ↓ roba, ↑ deshace' },
  scoreLabel: 'puntos',
  variantsLabel: 'Robar',
  choices: {
    '1': { label: 'Robar 1', hint: 'Se gira una carta cada vez' },
    '3': { label: 'Robar 3', hint: 'Se giran tres cada vez: el reto clásico' },
  },
};

export default es;
