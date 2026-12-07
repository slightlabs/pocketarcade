import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Un crucigrama sin pistas: coloca cada palabra de la lista (en inglés) para que todos los cruces coincidan.',
  controls: { touch: 'Toca un hueco y luego una palabra; toca de nuevo un hueco lleno para vaciarlo', keyboard: 'Flechas para moverte, Espacio elige un hueco, luego flechas y Espacio eligen palabra, 0 vacía' },
  scoreLabel: 'puntos',
  choices: { easy: { hint: '6 palabras' }, normal: { hint: '9 palabras' }, hard: { hint: '12 palabras' } },
};

export default es;
