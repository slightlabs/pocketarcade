import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  title: 'A contar',
  description: 'Cuenta las figuras del dibujo y toca el número correcto. Diez rondas tranquilas.',
  controls: { touch: 'Toca el número que corresponde', keyboard: 'Escribe el número, o flechas y Espacio' },
  scoreLabel: 'puntos',
  choices: { easy: { hint: 'Hasta 5, sin nada que despiste' }, normal: { hint: 'Hasta 10, con otras figuras' }, hard: { hint: 'Hasta 15, vale cualquier color' } },
};

export default es;
