import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Toca cambios en una torre de campanas. Cada cambio intercambia campanas vecinas y ninguna se mueve más de un puesto, como en un campanario de verdad. Pasa de la vuelta a una fila con nombre, como Reinas, Tittums o Vuelta atrás, con los menos cambios posibles. Más adelante el tiple se queda delante, o debe moverse en cada cambio. Escucha cada fila y mira cómo los caminos de las campanas se dibujan en el gráfico. Veinticuatro toques de cuatro a ocho campanas, con un par exacto para cada uno. Se guarda solo.',
  controls: {
    touch: 'Toca entre dos campanas para cambiarlas y luego Tocar; Deshacer vuelve atrás y Pista muestra un buen cambio',
    keyboard: 'Los dígitos eligen un par (1 son las campanas uno y dos), flechas eligen y Arriba o Abajo marcan, Espacio toca, 0 deshace, E pista, Q toques',
  },
  scoreLabel: 'puntos',
};

export default es;
