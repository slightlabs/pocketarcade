import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Haz rebotar la bola y rompe todos los ladrillos.',
  controls: { touch: 'Arrastra para mover · toca para lanzar', keyboard: '← → para moverte · Espacio para lanzar' },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: '5 vidas, pala más ancha, bola más lenta' },
    normal: { hint: '3 vidas' },
    hard: { hint: '2 vidas, pala estrecha, bola más rápida' },
  },
};

export default es;
