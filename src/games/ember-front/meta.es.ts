import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Táctica de bolsillo: cuatro unidades, un movimiento por turno. Rompe la línea enemiga en ocho batallas.',
  controls: {
    touch: 'Toca una unidad, toca adónde debe ir y luego toca un enemigo para atacar',
    keyboard: 'Flechas mueven el cursor, Espacio elige, 5 termina el turno, 0 vuelve atrás',
  },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: 'Un comandante despistado' },
    normal: { hint: 'Piensa una jugada por delante' },
    hard: { hint: 'Piensa dos jugadas por delante' },
  },
};

export default es;
