import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Una carrera de pesca en cinco aguas, desde un estanque hasta alta mar. Lanza, clava cuando se hunda el flotador y cansa a cada pez con un sedal que puede romperse. Treinta especies con su cebo, su profundidad y su hora; vende la pesca para mejores aparejos hasta llenar el diario. Se guarda sola.',
  controls: {
    touch: 'Mantén sobre el agua para cargar y suelta para lanzar; toca para clavar; mantén para recoger y suelta para aflojar',
    keyboard: 'Mantén Espacio para cargar y suelta para lanzar; Espacio clava; mantén Espacio para recoger; flechas y Espacio en los menús',
  },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: 'Peces más suaves, picadas más largas' },
    normal: { hint: 'Una pelea justa' },
    hard: { hint: 'Peces fuertes, picadas rápidas' },
  },
};

export default es;
