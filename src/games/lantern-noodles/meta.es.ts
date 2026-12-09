import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Lleva un puesto de fideos en un mercado nocturno durante 24 noches. Hierve fideos, sirve caldo de miso, claro o picante, añade ingredientes, cuece empanadillas al vapor y sirve té a cada cliente antes de que pierda la paciencia. Mejora el puesto entre noches. Se guarda mientras juegas.',
  controls: {
    touch: 'Toca ollas, caldos e ingredientes para cocinar; toca un cuenco y luego a un cliente para servir',
    keyboard: 'Las flechas se mueven entre puestos, Espacio toca',
  },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: 'Clientes pacientes, metas menores' },
    normal: { hint: 'La temporada completa' },
    hard: { hint: 'Clientes con prisa, metas mayores' },
  },
};

export default es;
