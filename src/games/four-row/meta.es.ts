import type { MetaText } from '../../registry/kit';
import { opponentEs } from '../../registry/kit.es';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  title: 'Cuatro en Raya',
  description: 'Deja caer fichas y alinea cuatro antes que tu rival. Vence al ordenador partida tras partida, o juega con alguien.',
  controls: { touch: 'Toca una columna para soltar una ficha', keyboard: '← → eligen columna, Espacio suelta (o 1–7)' },
  scoreLabel: 'puntos',
  ...opponentEs('Un ordenador tranquilo', 'Piensa unas jugadas por delante', 'Piensa seis jugadas por delante'),
};

export default es;
