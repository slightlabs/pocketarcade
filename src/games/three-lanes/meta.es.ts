import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Un duelo de cartas de faroles y cálculo: nueve cartas, tres carriles y una jugada oculta por ronda.',
  controls: { touch: 'Toca una carta y luego un carril', keyboard: '1–9 eligen carta, ← → eligen carril, Espacio la juega' },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: 'Juega a lo loco' },
    normal: { hint: 'Sopesa sus opciones' },
    hard: { hint: 'Lee toda la mano' },
  },
};

export default es;
