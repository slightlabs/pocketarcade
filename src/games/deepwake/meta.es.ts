import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description:
    'Pilota un submarino con foco en una enorme cueva submarina. Recoge conchas, perlas, oro y gemas, esquiva medusas y anguilas luminosas y sube antes de quedarte sin aire. Mejora el submarino en el muelle para bajar más hondo y recuperar cinco reliquias perdidas. Se guarda mientras juegas.',
  controls: {
    touch: 'Arrastra en cualquier parte para dirigir como un joystick; toca los botones del muelle para mejorar y bucear',
    keyboard: 'Las flechas dirigen; en el muelle, las flechas eligen y Espacio confirma',
  },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: 'Más aire, criaturas más mansas' },
    normal: { hint: 'La expedición completa' },
    hard: { hint: 'Menos aire, criaturas más fieras' },
  },
};

export default es;
