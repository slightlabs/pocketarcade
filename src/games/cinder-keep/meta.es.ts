import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Defiende un castillo durante diez noches. Lucha junto a tus torres en la oscuridad y, de día, invierte en murallas, torres y tu héroe. Se guarda cada amanecer.',
  controls: {
    touch: 'Arrastra en cualquier parte para mover al héroe, que golpea solo; toca Estallido para una ráfaga de brasas; de día, toca los botones',
    keyboard: 'Flechas para moverte, Espacio para el estallido; de día, las flechas eligen un botón y Espacio lo pulsa',
  },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: 'Bandas más pequeñas y débiles' },
    normal: { hint: 'El asedio completo' },
    hard: { hint: 'Bandas más grandes y duras' },
  },
};

export default es;
