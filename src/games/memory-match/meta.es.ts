import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  title: 'Parejas',
  description: 'Da la vuelta a dos cartas cada vez y recuerda dónde están las figuras para encontrar todas las parejas.',
  controls: { touch: 'Toca una carta para darle la vuelta', keyboard: 'Flechas para moverte, Espacio da la vuelta' },
  scoreLabel: 'puntos',
  choices: { easy: { hint: '6 parejas' }, normal: { hint: '8 parejas' }, hard: { hint: '10 parejas' } },
};

export default es;
