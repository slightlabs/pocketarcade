import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Arrastra piezas al tablero. Completa una fila o columna para despejarla.',
  controls: { touch: 'Arrastra una pieza al tablero', keyboard: 'Flechas para moverte, Espacio coloca (o cambia de pieza)' },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: 'Más piezas pequeñas' },
    normal: { hint: 'Una mezcla equilibrada' },
    hard: { hint: 'Más piezas grandes' },
  },
};

export default es;
