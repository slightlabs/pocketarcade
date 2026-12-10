import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Lleva una señal de radio desde la estación hasta cada pueblo, por colinas de verdad. Las antenas solo enlazan si están a su alcance y la línea entre sus puntas libra el terreno: una loma, o un bosque encima, corta la señal. El agua nunca la corta. Mantén el dedo en el mapa para ver qué alcanzaría una antena ahí y suelta para construirla. Los pueblos reciben la señal pero no la pasan. Treinta mapas entre praderas, costa, tierras altas, bosque viejo y altas cumbres; tres estrellas si igualas el par. Se guarda solo.',
  controls: {
    touch: 'Mantén pulsado el mapa para ver qué alcanzaría una antena y suelta para construirla; toca una antena para quitarla',
    keyboard: 'Flechas mueven, Espacio pone o quita una antena, 0 o Retroceso deshace, 1 pista, 2 borra, Q mapas',
  },
  scoreLabel: 'puntos',
};

export default es;
