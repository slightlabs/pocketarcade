import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Encuentra las palabras ocultas de un tema. Arrastra sobre las letras para rodearlas.',
  controls: { touch: 'Arrastra sobre una palabra, o toca su primera y última letra', keyboard: 'Flechas para moverte, Espacio marca el inicio y el final, 0 para una pista' },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: '8×8, horizontal y vertical' },
    normal: { hint: '10×10, con diagonales' },
    hard: { hint: '11×11, en cualquier dirección' },
  },
};

export default es;
