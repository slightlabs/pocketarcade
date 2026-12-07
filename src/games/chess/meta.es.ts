import type { MetaText } from '../../registry/kit';
import { opponentEs } from '../../registry/kit.es';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  title: 'Ajedrez',
  description: 'El juego completo: enroque, al paso, coronación, jaque mate y todas las tablas. Contra el ordenador o con alguien.',
  controls: { touch: 'Toca una pieza y luego una casilla marcada', keyboard: 'Flechas para moverte, Espacio elige pieza y casilla, 0 cancela, 1–4 eligen la coronación' },
  scoreLabel: 'puntos',
  ...opponentEs('Principiante', 'Mira dos jugadas por delante', 'Mira tres jugadas por delante, y las capturas'),
};

export default es;
