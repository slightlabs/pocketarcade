import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Una campaña táctica de doce batallas. Mueve a tu caballero, arquera, maga y clérigo por bosques, colinas y ríos, súbelos de nivel, recluta más y enfréntate al Caudillo y a la Sierpe de Ascuas. Se guarda cada jugada.',
  controls: {
    touch: 'Toca una unidad, una casilla azul para moverla y luego dos veces un enemigo rojo para atacar (verde para curar)',
    keyboard: 'Flechas mueven el cursor, Espacio selecciona, 0 cancela, Q espera, E termina el turno',
  },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: 'Enemigos más débiles y escasos' },
    normal: { hint: 'Una lucha justa' },
    hard: { hint: 'Bandas más fuertes y numerosas' },
  },
};

export default es;
