import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Convierte una palabra en otra cambiando una letra cada vez. Cada paso debe ser una palabra real (en inglés).',
  controls: { touch: 'Toca letras y luego Enviar; toca un peldaño para volver a él', keyboard: 'Escribe una palabra, Intro la añade, 0 baja un peldaño, 1 da una pista' },
  scoreLabel: 'puntos',
  choices: { easy: { hint: 'Par de 2 a 4' }, normal: { hint: 'Par de 3 a 5' }, hard: { hint: 'Par de 4 a 6' } },
};

export default es;
