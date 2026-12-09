import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Un matamarcianos vertical en cinco fases, de los mares de coral al borde estelar, cada una con un jefe y su tormenta de balas. Mejora tu nave, encadena medallas, lanza bombas y elige una mejora tras cada fase. Se guarda en cada fase.',
  controls: {
    touch: 'Arrastra en cualquier parte para volar; disparas solo; toca BOMBA para limpiar la pantalla',
    keyboard: 'Flechas para volar, Espacio lanza una bomba',
  },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: 'Balas más lentas y una nave extra' },
    normal: { hint: 'La tormenta completa' },
    hard: { hint: 'Fuego más rápido y denso' },
  },
};

export default es;
