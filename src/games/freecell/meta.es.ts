import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  title: 'Carta blanca',
  description: 'Todas las cartas boca arriba: usa las celdas libres para llevar los cuatro palos a casa, del as al rey. Casi todas las partidas tienen solución.',
  controls: { touch: 'Toca una carta o escalera para moverla, o arrástrala', keyboard: 'Flechas eligen celda o columna, Espacio mueve, Abajo a una celda libre, Arriba deshace' },
  scoreLabel: 'puntos',
  variantsLabel: 'Celdas libres',
  choices: { '4': { label: '4 celdas', hint: 'Clásico' }, '3': { label: '3 celdas', hint: 'Más difícil' }, '2': { label: '2 celdas', hint: 'Para expertos' } },
};

export default es;
