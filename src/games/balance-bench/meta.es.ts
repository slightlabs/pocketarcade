import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Álgebra con dibujos: lee las balanzas en equilibrio y descubre cuánto pesa cada figura.',
  controls: { touch: 'Toca una figura bajo las balanzas, luego su peso y Comprobar', keyboard: '← → eligen figura · 1–9 su peso · Espacio comprueba' },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: 'Dos o tres figuras, con un punto de partida claro' },
    normal: { hint: 'Tres figuras; más adelante, figuras en ambos lados' },
    hard: { hint: 'Hasta cuatro figuras; compara balanzas para resolverlas' },
  },
};

export default es;
