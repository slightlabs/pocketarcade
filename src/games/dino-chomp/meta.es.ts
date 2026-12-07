import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Corre, salta, muerde y gira con tu dinosaurio por el bosque, los acantilados, el fuego y el espacio hasta el trofeo.',
  controls: {
    touch: 'Mantén ◀ ▶ para correr, Saltar (mantén para saltar más), Morder para morder; en el aire, Morder gira',
    keyboard: '← → para correr, Espacio o ↑ saltan, ↓ muerde (gira en el aire)',
  },
  scoreLabel: 'puntos',
  padAction: 'Saltar',
  padAction2: 'Morder',
  choices: {
    easy: { hint: '5 vidas, criaturas más lentas' },
    normal: { hint: '3 vidas' },
    hard: { hint: '2 vidas, criaturas más rápidas' },
  },
};

export default es;
