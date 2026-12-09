import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Un golpe sigiloso por turnos en veinticuatro plantas de un museo, una mansión y una cámara acorazada. Los guardias patrullan y las cámaras giran cada vez que das un paso: lee su luz, coge todas las gemas y sal sin ser visto. Deshaz cuanto quieras y bate el par para tres estrellas.',
  controls: {
    touch: 'Desliza o toca hacia una casilla para avanzar; cruceta, Esperar, Deshacer y Reiniciar abajo',
    keyboard: 'Las flechas avanzan, Espacio espera, Q deshace, E reinicia',
  },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: 'Menos guardias, linternas más cortas' },
    normal: { hint: 'El turno de noche completo' },
    hard: { hint: 'Más guardias, más alcance' },
  },
};

export default es;
