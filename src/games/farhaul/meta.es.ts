import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Una carrera de comerciante espacial: 120 días entre diez sistemas estelares. Compra grano donde crece y véndelo donde lo buscan, persigue las escaseces de las noticias, acepta contratos de entrega y enfréntate a piratas, pecios y patrullas. Mejora bodega, motor, cañones y escudos, y retírate con tu patrimonio. Se guarda solo.',
  controls: {
    touch: 'Toca pestañas, mercancías y botones; toca una estrella del mapa y luego Saltar',
    keyboard: 'Las flechas recorren los botones, Espacio pulsa',
  },
  scoreLabel: 'créditos',
  choices: {
    easy: { hint: 'Más dinero inicial, menos piratas' },
    normal: { hint: 'Un mercado justo' },
    hard: { hint: 'Márgenes finos, más piratas' },
  },
};

export default es;
