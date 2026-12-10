import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Lleva la caja: da a cada cliente el cambio justo, con las menos monedas posibles. Aprende a contar como un tendero. Atiende La tienda durante doce días en seis tiendas, con cestas que sumar, clientes que ayudan y una caja que se queda sin monedas, ganando estrellas cada día, o juega a la caja clásica.',
  controls: { touch: 'Toca monedas para formar el cambio y luego Dar', keyboard: '1–8 añaden una moneda · 0 quita una · flechas y Espacio · Espacio da el cambio' },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: 'Cambio de 10 o 20, monedas hasta 10' },
    normal: { hint: 'Precios hasta 95, monedas hasta 50' },
    hard: { hint: 'Precios de cientos, también billetes' },
  },
};

export default es;
