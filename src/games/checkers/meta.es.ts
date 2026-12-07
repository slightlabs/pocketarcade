import type { MetaText } from '../../registry/kit';
import { opponentEs } from '../../registry/kit.es';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  title: 'Damas',
  description: 'Salta en diagonal sobre las piezas del rival y corona las tuyas. Comer es obligatorio.',
  controls: { touch: 'Toca una pieza y luego adónde va (cada salto si come varias)', keyboard: 'Flechas para moverte, Espacio elige pieza y casillas, 0 cancela' },
  scoreLabel: 'puntos',
  ...opponentEs('Comete errores', 'Piensa cuatro jugadas por delante', 'Piensa seis jugadas por delante'),
};

export default es;
