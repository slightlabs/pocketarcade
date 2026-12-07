import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Planta semillas y deja que el jardín crezca a tu manera. Supera a la máquina para ganar.',
  controls: { touch: 'Toca la tierra para ver la jugada, toca otra vez para plantar', keyboard: 'Flechas para moverte, Espacio planta, 0 deshace' },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: 'Una jardinera relajada' },
    normal: { hint: 'Planea cada ronda' },
    hard: { hint: 'Piensa una ronda por delante' },
  },
};

export default es;
