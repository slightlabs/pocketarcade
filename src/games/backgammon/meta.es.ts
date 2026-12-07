import type { MetaText } from '../../registry/kit';
import { opponentEs } from '../../registry/kit.es';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  title: 'Backgammon',
  description: 'Tira los dados y lleva tus quince fichas a casa, comiendo fichas sueltas y bloqueando por el camino. El gammon cuenta doble.',
  controls: { touch: 'Tira, toca una ficha con anillo y luego un punto (o la bandeja para sacar); Deshacer y Hecho', keyboard: 'Flechas eligen punto, Espacio elige/mueve, 1 tira o termina el turno, 0 deshace' },
  scoreLabel: 'puntos',
  ...opponentEs('Comete errores', 'Juega con sensatez', 'Calcula cada tiro a sus fichas sueltas'),
};

export default es;
