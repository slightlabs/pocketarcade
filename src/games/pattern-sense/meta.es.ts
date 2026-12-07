import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Retos de lógica: encuentra el número que sigue o la pieza que falta. Aprende la regla tras cada respuesta.',
  controls: { touch: 'Toca una de las cuatro respuestas', keyboard: '1–4 responden · también flechas y Espacio' },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: 'Empieza con pasos sencillos' },
    normal: { hint: 'Empieza en el nivel 2' },
    hard: { hint: 'Empieza en el nivel 4: primos, series entrelazadas' },
  },
};

export default es;
