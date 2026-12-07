import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Quince días para comerciar con trigo, tela, vidrio y especias. Lee las noticias, compra barato y vende caro.',
  controls: {
    touch: 'Toca Comprar y Vender en cada producto y luego Día siguiente',
    keyboard: '↑ ↓ eligen producto, → compra, ← vende, 5 compra el máximo, 0 lo vende todo, Espacio pasa al día siguiente',
  },
  scoreLabel: 'oro',
  choices: {
    easy: { hint: 'Más oro, noticias con 3 días de antelación' },
    normal: { hint: 'Noticias con 2 días de antelación' },
    hard: { hint: 'Menos oro, noticias con un día, precios locos' },
  },
};

export default es;
