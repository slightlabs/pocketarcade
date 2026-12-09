import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Construye puentes de calzada, madera y acero, y haz pasar un coche, un camión o un autobús. Las vigas se doblan y se rompen con física real. Veinte huecos en tres regiones, con estrellas por gastar poco. Se guarda mientras juegas.',
  controls: {
    touch: 'Arrastra desde una unión para poner una viga (o toca dos puntos); elige material abajo; Probar envía el vehículo',
    keyboard: 'Las flechas mueven el cursor, Espacio elige y construye, Q cambia de material, E prueba',
  },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: 'Vigas más fuertes' },
    normal: { hint: 'Vigas normales' },
    hard: { hint: 'Vigas más débiles' },
  },
};

export default es;
