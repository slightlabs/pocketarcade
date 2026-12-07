import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Corre, salta y aplasta enemigos por cinco mundos hasta encender el faro.',
  controls: { touch: 'Mantén ◀ ▶ para correr, toca Saltar (mantén para saltar más)', keyboard: '← → para correr, Espacio o ↑ saltan (mantén para saltar más)' },
  scoreLabel: 'puntos',
  padAction: 'Saltar',
  choices: {
    easy: { hint: '5 vidas, enemigos más lentos' },
    normal: { hint: '3 vidas' },
    hard: { hint: '2 vidas, enemigos más rápidos' },
  },
};

export default es;
