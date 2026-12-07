import type { MetaText } from '../../registry/kit';
import { opponentEs } from '../../registry/kit.es';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  title: 'Tres en raya definitivo',
  description: 'Nueve partidas de tres en raya en una. Donde juegas decide dónde debe jugar tu rival.',
  controls: { touch: 'Toca una casilla de un tablero iluminado', keyboard: 'Flechas para moverte, Espacio juega' },
  scoreLabel: 'puntos',
  ...opponentEs('Comete errores', 'Mira unas jugadas por delante', 'Mira más lejos'),
};

export default es;
