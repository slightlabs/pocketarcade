import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  title: 'Colorea por números',
  description: 'Elige un color y pinta cada casilla con su número para descubrir un dibujo de píxeles.',
  controls: { touch: 'Toca un color y luego toca o arrastra sobre las casillas con su número', keyboard: 'Los números eligen color, flechas para moverte, Espacio pinta' },
  scoreLabel: 'puntos',
  variantsLabel: 'Dibujo',
  choices: { small: { label: 'Pequeño', hint: '10×10, para pintar rápido' }, big: { label: 'Grande', hint: '14×14, con más detalle' } },
};

export default es;
