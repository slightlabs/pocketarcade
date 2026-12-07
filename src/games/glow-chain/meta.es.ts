import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Deja caer parejas de orbes. Une cuatro del mismo color para explotarlos y provoca cadenas.',
  controls: { touch: 'Arrastra para mover, toca para girar, desliza hacia abajo para soltar', keyboard: '← → mueven, ↑ gira, ↓ acelera, Espacio suelta' },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: '4 colores, empieza despacio' },
    normal: { hint: '4 colores' },
    hard: { hint: '5 colores, empieza rápido' },
  },
};

export default es;
