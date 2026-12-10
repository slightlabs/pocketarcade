import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Cuarenta puzles de tirachinas gravitatorio en cuatro sectores del espacio. Tira hacia atrás para lanzar tu sonda, deja que los planetas curven su trayectoria y llega a la baliza; recoge todos los cristales para tres estrellas. Lunas en órbita, agujeros negros, asteroides y agujeros de gusano se suman al avanzar.',
  controls: {
    touch: 'Arrastra hacia atrás y suelta para lanzar; toca en vuelo para impulsar',
    keyboard: 'Izquierda/Derecha apuntan, Arriba/Abajo potencia, Espacio lanza (e impulsa en vuelo), E para niveles',
  },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: 'Vista previa larga, baliza grande, dos impulsos' },
    normal: { hint: 'Un vuelo justo' },
    hard: { hint: 'Vista previa corta, baliza pequeña' },
  },
};

export default es;
