import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'El juego de apuestas de Sri Lanka. Apuesta por puntos, esconde una carta de triunfo y caza las jotas y los nueves con tu compañero.',
  controls: { touch: 'Toca − + para fijar la apuesta, luego Apostar o Paso. Toca una carta para jugarla', keyboard: '← → fijan la apuesta o eligen carta, Espacio apuesta o juega, ↓ pasa' },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: 'Apuestan con cautela y a menudo juegan al azar' },
    normal: { hint: 'Apuestan con calma y cuentan las cartas altas' },
    hard: { hint: 'Apuestan más fuerte y recuerdan quién no tiene un palo' },
  },
};

export default es;
