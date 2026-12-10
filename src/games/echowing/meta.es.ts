import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Guía a un murciélago fuera de cuevas totalmente oscuras con su sonar. Solo ves la roca cuando tu eco la recorre: emite para iluminar las paredes un instante y vuela de memoria. Rozar una pared con suavidad no pasa nada; chocar cuesta una vida. Las polillas brillan en la oscuridad y cada pocas que comes recuperas una vida, pero los ecos despiertan a los búhos y del techo caen gotas. Veinticuatro cavernas en cuatro sistemas de cuevas, tres estrellas cada una. Se guarda solo.',
  controls: {
    touch: 'Mantén y arrastra en cualquier lugar para volar como un joystick; toca para emitir',
    keyboard: 'Flechas para volar, Espacio para emitir',
  },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: 'Cuevas más anchas, búhos lentos' },
    normal: { hint: 'La auténtica oscuridad' },
    hard: { hint: 'Cuevas estrechas, búhos rápidos' },
  },
};

export default es;
