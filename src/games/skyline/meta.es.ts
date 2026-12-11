import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Construye una ciudad donde cada torre de una fila o columna tenga distinta altura. Los números del borde dicen cuántas torres se ven desde ahí: las altas tapan a las bajas. Treinta niveles y modo sin fin.',
  controls: { touch: 'Toca una casilla y luego un número', keyboard: 'Flechas mueven, Espacio elige, 1–6 ponen la altura' },
  scoreLabel: 'puntos',
};

export default es;
