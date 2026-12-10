import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Teje un dibujo descubriendo su esquema. Cada hilo de urdimbre pasa por un lizo y cada pasada de trama levanta algunos lizos. Donde una urdimbre levantada cruza la trama se ve su color; en el resto se ve la trama. Marca las pasadas, el pasado de hilos o ambos hasta que tu tela coincida con el dibujo. Veinticinco telas: tafetán, sargas, cuadros de color y ligamento y pata de gallo, y al final esquemas completos donde vale cualquier respuesta que teja la misma tela. Las pistas cuestan una estrella. Se guarda solo.',
  controls: {
    touch: 'Toca las casillas de la derecha para levantar lizos en cada pasada, o la cuadrícula de arriba para pasar una urdimbre; arrastra para marcar varias',
    keyboard: 'Flechas mueven, Espacio marca, E o Q cambian entre pasado y pasadas, 1 pista, 0 borra',
  },
  scoreLabel: 'puntos',
};

export default es;
