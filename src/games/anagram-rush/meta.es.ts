import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Forma todas las palabras que puedas con seis letras (en inglés). Encuentra una de seis letras para pasar de ronda.',
  controls: { touch: 'Toca letras y luego Enviar; Mezclar las reordena', keyboard: 'Escribe una palabra, Intro o Espacio la puntúa, Retroceso borra, 0 mezcla, 1 siguiente ronda' },
  scoreLabel: 'puntos',
  choices: { easy: { hint: '2:30 por ronda' }, normal: { hint: '2:00 por ronda' }, hard: { hint: '1:30 por ronda' } },
};

export default es;
