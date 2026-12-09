import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Mazmorra a la luz de la antorcha: baja quince pisos, elige reliquias y vence a tres guardianes. La partida se guarda.',
  controls: {
    touch: 'Desliza, usa la cruceta o toca junto a tu héroe para moverte y atacar. Toca la poción para curarte',
    keyboard: 'Flechas para moverte y atacar, Espacio espera un turno, Q bebe una poción, 1–3 eligen reliquia',
  },
  scoreLabel: 'puntos',
  variantsLabel: 'Héroe',
  choices: {
    warrior: { label: 'Guerrero', hint: 'Más vida y defensa' },
    rogue: { label: 'Pícaro', hint: 'Críticos y más oro' },
    seer: { label: 'Vidente', hint: 'Ve más lejos, pociones más fuertes' },
  },
};

export default es;
