import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Dirige un santuario de fauna durante tres años. Traza caminos, construye hábitats de pradera, sabana, ártico y selva, adopta doce especies y mantén a los visitantes comidos, descansados y encantados para cumplir las metas de cada año. Se guarda mientras juegas.',
  controls: {
    touch: 'Elige una herramienta abajo y toca o arrastra en el mapa; toca un hábitat para adoptar animales',
    keyboard: 'Las flechas mueven el cursor, Espacio construye, Q y E cambian de herramienta',
  },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: 'Más dinero, más visitantes' },
    normal: { hint: 'El santuario estándar' },
    hard: { hint: 'Presupuesto justo, menos visitantes' },
  },
};

export default es;
