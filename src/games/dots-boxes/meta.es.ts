import type { MetaText } from '../../registry/kit';
import { opponentEs } from '../../registry/kit.es';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  title: 'Puntos y cajas',
  description: 'Unid puntos por turnos. Cierra un cuadro para ganarlo y vuelve a jugar; gana quien tenga más cuadros.',
  controls: { touch: 'Toca entre dos puntos para trazar una línea', keyboard: 'Flechas eligen una línea, Espacio la traza' },
  scoreLabel: 'puntos',
  ...opponentEs('A veces regala cuadros', 'Juega seguro y gana lo que puede', 'Domina las cadenas del final'),
};

export default es;
