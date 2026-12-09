import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Una escalada de construcción de mazos en tres actos. Elige tu camino, lucha con cartas contra enemigos que muestran su próxima jugada, reúne reliquias y cartas, y vence a tres jefes. Se guarda tras cada jugada.',
  controls: {
    touch: 'Toca una carta para jugarla (toca un enemigo para apuntar); Fin de turno al terminar; toca el mapa para elegir camino',
    keyboard: '1–9 juegan una carta, Izquierda/Derecha apuntan, Espacio confirma, E termina el turno; flechas y Espacio en lo demás',
  },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: 'Enemigos más blandos' },
    normal: { hint: 'La escalada prevista' },
    hard: { hint: 'Enemigos más duros' },
  },
};

export default es;
