import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Guía a una bandada de estorninos hacia el norte en su migración de doce etapas. Cada ave vuela con sus vecinas y sigue tu dedo, así que toda la nube gira y se estira como una sola. Mantente unida: los halcones cazan a las rezagadas, pero un halcón que se lanza contra un remolino denso se confunde y se rinde. Pasa la bandada por huecos entre árboles y torres eléctricas, esquiva rayos en los frentes de tormenta y recoge estorninos solitarios. La bandada pasa de una etapa a otra hasta llegar al dormidero. Se guarda tras cada etapa.',
  controls: {
    touch: 'Arrastra para guiar la bandada',
    keyboard: 'Flechas mueven el punto de guía',
  },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: 'Menos halcones, huecos más anchos' },
    normal: { hint: 'Una migración de verdad' },
    hard: { hint: 'Halcones y huecos estrechos' },
  },
};

export default es;
