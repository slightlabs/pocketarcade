import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Desliza el tablero para fusionar gemas iguales. Caen piedras: fusiona gemas a su lado para romperlas.',
  controls: { touch: 'Desliza o usa las flechas', keyboard: 'Flechas o WASD' },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: 'Una piedra cada 12 movimientos, se rompe de un golpe' },
    normal: { hint: 'Una piedra cada 9 movimientos, dos golpes para romperla' },
    hard: { hint: 'Una piedra cada 6 movimientos, dos golpes para romperla' },
  },
};

export default es;
