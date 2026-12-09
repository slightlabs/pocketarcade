import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Un campeonato de rally de ocho carreras contra cinco rivales. Derrapa en pistas de pradera, desierto, nieve y otoño, usa el nitro y gasta los premios en tu coche. Se guarda entre carreras.',
  controls: {
    touch: 'Mantén a la izquierda o derecha del centro para girar (más lejos gira más); mantén NITRO para acelerar',
    keyboard: 'Izquierda y derecha giran, Abajo frena, mantén Espacio para el nitro; flechas y Espacio en el taller',
  },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: 'Rivales más lentos' },
    normal: { hint: 'Una carrera de verdad' },
    hard: { hint: 'Rivales más rápidos' },
  },
};

export default es;
