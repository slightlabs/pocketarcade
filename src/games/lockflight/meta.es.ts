import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Sube y baja barcos por una escalera de esclusas ahorrando agua. Abre una compuerta y un escalón de agua cae por ella: el embalse llena la esclusa de abajo, una esclusa llena se vacía en la siguiente, y el agua que cae en una esclusa llena se derrama por el aliviadero y se pierde. Una puerta solo se abre con el agua al mismo nivel a ambos lados, y en cada esclusa cabe un barco. Cada unidad sacada del embalse cuenta, así que comparte el agua entre barcos que suben y bajan. Veinte escaleras, de una sola esclusa a escaleras con tramos cortos entre ellas, cada una con un par exacto. Se guarda solo.',
  controls: {
    touch: 'Toca un barco y luego una flecha para moverlo; toca 💧 bajo una puerta para dejar caer el agua',
    keyboard: 'Arriba y Abajo eligen barco, Izquierda y Derecha lo mueven, los dígitos abren la compuerta de esa puerta, 0 deshace, Q escaleras',
  },
  scoreLabel: 'puntos',
};

export default es;
