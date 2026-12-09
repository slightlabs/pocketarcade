import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Sobrevive diez minutos a las hordas de la noche. Tus armas disparan solas: camina, recoge gemas, sube de nivel y combina rayos, hojas, novas y relámpagos; después enfréntate al Señor de la Noche. Las monedas compran mejoras permanentes y abren nuevos mapas.',
  controls: {
    touch: 'Arrastra en cualquier parte para moverte; toca una carta para elegir mejora',
    keyboard: 'Las flechas mueven; 1–3 o flechas y Espacio eligen mejoras',
  },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: 'Hordas más débiles' },
    normal: { hint: 'La noche completa' },
    hard: { hint: 'Hordas más duras y rápidas' },
  },
};

export default es;
