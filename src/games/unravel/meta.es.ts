import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Un puzle de palabras que se desteje. Busca palabras ocultas sobre un tema en una cuadrícula de punto: cada una se deshace y las letras de arriba caen. Gana quien usa hasta la última letra. Sesenta niveles y un puzle nuevo cada día, en español o en inglés.',
  controls: {
    touch: 'Arrastra por letras que se tocan para formar una palabra',
    keyboard: 'Escribe una palabra y pulsa Intro; 1 pista, 2 deshacer, 3 reiniciar, 0 mapa',
  },
  scoreLabel: 'puntos',
};

export default es;
