import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Una carrera en el circuito de tenis. Tu jugador corre hacia la bola; tú eliges el momento del golpe cuando se cierra el anillo, deslizas a los lados para apuntar, arriba para potencia y abajo para una dejada. Saca lanzando y soltando. Ocho torneos en pista dura, tierra, hierba y bajo techo, tres rondas cada uno, contra rivales cada vez más rápidos y sólidos. Gana premios, entrena velocidad, potencia, control y saque, y sube en el ranking mundial. Se guarda solo.',
  controls: {
    touch: 'Pulsa y suelta para golpear (o lanzar y sacar); desliza mientras pulsas para apuntar',
    keyboard: 'Mantén y suelta Espacio para golpear o sacar; las flechas apuntan (arriba potencia, abajo dejada)',
  },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: 'Rivales más suaves' },
    normal: { hint: 'Un circuito justo' },
    hard: { hint: 'Rivales más certeros' },
  },
};

export default es;
