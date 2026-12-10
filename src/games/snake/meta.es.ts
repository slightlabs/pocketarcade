import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Come, crece y no te muerdas la cola. Juega al Clásico para lograr un récord sin fin, o al Viaje por veinte jardines con muros, cada uno con su meta de manzanas y un tiempo par para las tres estrellas. Comer rápido suma combos, las manzanas doradas dan muchos puntos y las bayas ralentizan el tiempo. El progreso del Viaje se guarda solo.',
  controls: { touch: 'Desliza o usa las flechas; toca para elegir modo', keyboard: 'Flechas o WASD; Espacio elige' },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: 'Más lenta, y los bordes dan la vuelta' },
    normal: { hint: 'Acelera a medida que creces' },
    hard: { hint: 'Rápida desde el primer movimiento' },
  },
};

export default es;
