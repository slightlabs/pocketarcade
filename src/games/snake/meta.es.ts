import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Come, crece y no te muerdas la cola.',
  controls: { touch: 'Desliza o usa las flechas', keyboard: 'Flechas o WASD' },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: 'Más lenta, y los bordes dan la vuelta' },
    normal: { hint: 'Acelera a medida que creces' },
    hard: { hint: 'Rápida desde el primer movimiento' },
  },
};

export default es;
