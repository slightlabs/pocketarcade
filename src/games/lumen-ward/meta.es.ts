import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Construye torres que dan forma al laberinto y aleja las sombras de tu farol durante veinte oleadas.',
  controls: {
    touch: 'Elige una torre y toca el tablero para construirla. Toca una torre para mejorarla o venderla',
    keyboard: 'Flechas para moverte, 1–4 construyen, 5 mejora, 0 vende, Espacio empieza la oleada o cambia la velocidad',
  },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: 'Más vidas y oro' },
    normal: { hint: 'Una lucha igualada' },
    hard: { hint: 'Sombras duras, menos vidas' },
  },
};

export default es;
