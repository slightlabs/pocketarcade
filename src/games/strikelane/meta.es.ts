import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Una carrera en la liga de bolos. Arrastra la bola para elegir posición y desliza hacia arriba para lanzar: desliza más rápido para más velocidad y gira al final para dar efecto. La bola patina por el aceite y curva en la madera seca, y los bolos caen unos sobre otros. Seis boleras de neón con distintos patrones de aceite, tres rondas de partidas de diez tiradas contra rivales y una tienda para potencia, efecto y precisión. Se guarda solo.',
  controls: {
    touch: 'Arrastra la bola para elegir posición; desliza hacia arriba para lanzar y gira al final para dar efecto',
    keyboard: 'Izquierda/derecha posición, arriba/abajo efecto, Q/E apuntar, mantén y suelta Espacio para lanzar',
  },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: 'Rivales más suaves' },
    normal: { hint: 'Una liga justa' },
    hard: { hint: 'Rivales más certeros' },
  },
};

export default es;
