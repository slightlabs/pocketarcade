import type { MetaText } from '../../registry/kit';
import { opponentEs } from '../../registry/kit.es';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  title: 'Dominó',
  description: 'Coloca fichas que encajen en los extremos, roba del montón si no puedes y quédate sin fichas antes. Gana quien llega a 100.',
  controls: { touch: 'Toca una ficha con anillo; si encaja en los dos lados, elige Izquierda o Derecha; Robar o Pasar si no puedes', keyboard: 'Flechas eligen ficha, Espacio la juega, 1/2 eligen el extremo, Espacio roba o pasa' },
  scoreLabel: 'puntos',
  ...opponentEs('Juega cualquier ficha que encaje', 'Se quita primero las fichas más pesadas', 'Recuerda lo que te falta y te cierra'),
};

export default es;
