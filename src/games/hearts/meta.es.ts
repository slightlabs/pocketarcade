import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  title: 'Corazones',
  description: 'Esquiva los corazones y la reina de picas en este juego de bazas para cuatro contra el ordenador. Gana la puntuación más baja.',
  controls: { touch: 'Toca tres cartas para pasarlas y luego toca una carta para jugarla', keyboard: 'Flechas eligen carta, Espacio selecciona o juega, Arriba pasa' },
  scoreLabel: 'puntos',
  choices: { easy: { hint: 'Rivales tranquilos' }, normal: { hint: 'Juego sensato' }, hard: { hint: 'Pases y jugadas más afinados' } },
};

export default es;
