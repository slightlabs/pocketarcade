import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'El juego de bazas de Sri Lanka. Forma equipo con tu compañero, elige triunfo y gana la mayoría de las ocho bazas.',
  controls: { touch: 'Toca un palo para elegir triunfo y una carta para jugarla', keyboard: '← → eligen carta, Espacio la juega · 1–4 eligen triunfo' },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: 'Rivales tranquilos' },
    normal: { hint: 'Jugadores que cuentan las cartas altas' },
    hard: { hint: 'Jugadores que recuerdan quién no tiene un palo' },
  },
};

export default es;
