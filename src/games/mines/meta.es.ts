import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Despeja el campo sin pisar una mina. Los números dicen cuántas hay al lado.',
  controls: { touch: 'Toca para cavar, mantén para poner bandera (o cambia al modo Bandera)', keyboard: 'Flechas para moverte, Espacio cava, 0 o Retroceso pone bandera' },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: '9×11, 12 minas' },
    normal: { hint: '10×14, 24 minas' },
    hard: { hint: '12×17, 42 minas' },
  },
};

export default es;
