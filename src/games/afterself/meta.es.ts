import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Un rompecabezas de bucles temporales en el que te ayudas a ti mismo. Cada bucle tiene unos pocos turnos; cuando se acaban, el tiempo retrocede y tu yo pasado repite cada movimiento a tu lado. Las placas mantienen las puertas abiertas solo mientras alguien está encima, así que un yo espera en una placa mientras el siguiente pasa, las cajas dejan placas pulsadas para siempre y, en las salas más difíciles, cruzas puertas en el único turno en que un yo que pasa las abre. Doce salas hechas a mano, con deshacer. Se guarda solo.',
  controls: {
    touch: 'Desliza para moverte; botones de Esperar, Deshacer y Rebobinar bajo la sala',
    keyboard: 'Flechas mueven, Espacio espera, Q o Retroceso deshace, E rebobina',
  },
  scoreLabel: 'puntos',
};

export default es;
