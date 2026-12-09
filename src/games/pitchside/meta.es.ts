import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Una temporada de fútbol cinco: catorce partidos en vivo contra siete clubes rivales. Regatea, pasa, entra y tira, entrena a tu plantilla entre jornadas y escala en la clasificación. Se guarda entre partidos.',
  controls: {
    touch: 'Arrastra por el campo para correr; botones de Pase (o Entrada) y Tiro abajo',
    keyboard: 'Las flechas corren, Espacio pasa o entra, E tira',
  },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: 'Rivales más blandos' },
    normal: { hint: 'Una liga justa' },
    hard: { hint: 'Rivales más fuertes y agresivos' },
  },
};

export default es;
