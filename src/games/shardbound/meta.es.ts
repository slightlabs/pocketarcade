import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Una aventura de combinar tres: intercambia gemas para golpear, defenderte, curarte y cargar una Llamarada en veinticuatro combates y tres jefes. Sube de nivel, visita al mercader y vence al Dragón de Brasas. Se guarda mientras juegas.',
  controls: {
    touch: 'Arrastra una gema sobre su vecina, o toca dos vecinas, para intercambiarlas; toca Llamarada cuando brille',
    keyboard: 'Flechas para moverte, Espacio elige una gema y una flecha la intercambia, E lanza Llamarada',
  },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: 'Monstruos más débiles' },
    normal: { hint: 'La aventura completa' },
    hard: { hint: 'Monstruos más duros' },
  },
};

export default es;
