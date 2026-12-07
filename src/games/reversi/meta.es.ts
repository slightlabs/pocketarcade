import type { MetaText } from '../../registry/kit';
import { opponentEs } from '../../registry/kit.es';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Atrapa las fichas del rival entre las tuyas para darles la vuelta. Gana quien tenga más al llenarse el tablero.',
  controls: { touch: 'Toca una casilla para poner una ficha', keyboard: 'Flechas para moverte, Espacio coloca' },
  scoreLabel: 'puntos',
  ...opponentEs('Se lleva las más fichas que puede', 'Piensa dos jugadas por delante', 'Piensa cuatro jugadas por delante'),
};

export default es;
