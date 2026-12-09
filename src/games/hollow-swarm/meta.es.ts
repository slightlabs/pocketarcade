import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Sobrevive quince minutos a una horda luminosa. Tus armas disparan solas; elige una mejora en cada nivel.',
  controls: {
    touch: 'Arrastra en cualquier parte para moverte. Toca una carta para elegir mejora',
    keyboard: 'Flechas o WASD para moverte, 1–3 o flechas y Espacio eligen mejora',
  },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: 'Menos enemigos y más débiles' },
    normal: { hint: 'El enjambre completo' },
    hard: { hint: 'Más enemigos, y muerden más fuerte' },
  },
};

export default es;
