import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Gana a la máquina, set tras set.',
  controls: { touch: 'Arrastra para mover tu pala', keyboard: '← → o A D para moverte' },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: 'Un rival que perdona' },
    normal: { hint: 'La CPU mejora en cada set' },
    hard: { hint: 'Una CPU afilada desde el primer saque' },
  },
};

export default es;
