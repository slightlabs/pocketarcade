import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  title: 'Las diferencias',
  description: 'Dos dibujos y unos cuantos cambios. Toca todo lo que sea distinto en el dibujo de abajo.',
  controls: { touch: 'Toca una diferencia en cualquiera de los dibujos', keyboard: 'Flechas recorren los objetos, Espacio elige, 1 pista' },
  scoreLabel: 'puntos',
  choices: { easy: { hint: '3 diferencias' }, normal: { hint: '5 diferencias' }, hard: { hint: '7 diferencias' } },
};

export default es;
