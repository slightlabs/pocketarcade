import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  title: 'Ochos locos',
  description: 'Iguala el palo o el número para quedarte sin cartas primero; los ochos son comodines. Tú contra dos rivales, el primero a 100.',
  controls: { touch: 'Toca una carta para jugarla; toca el mazo para robar si no puedes', keyboard: 'Flechas eligen carta, Espacio juega, Abajo roba' },
  scoreLabel: 'puntos',
  choices: { easy: { hint: 'Rivales tranquilos' }, normal: { hint: 'Juego sensato' }, hard: { hint: 'Recuerda lo que te falta' } },
};

export default es;
