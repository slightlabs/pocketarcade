import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Dobla una hoja impresa hasta que lo que se ve desde arriba coincida con el dibujo. Arrastra desde un borde a través de un pliegue y esa parte se da la vuelta mostrando el reverso de sus casillas, así que cada doblez apila, refleja y oculta símbolos. El papel es tan fino que deja ver lo que hay impreso detrás. Treinta hojas, desde una tira de dos casillas hasta rompecabezas de seis por seis, cada una con su par, deshacer, reiniciar y una pista si te atascas. Se guarda solo.',
  controls: {
    touch: 'Arrastra desde una casilla a través de un pliegue para doblar todo desde ese borde',
    keyboard: 'Flechas mueven el cursor; Espacio y una flecha doblan; Q deshace, E da una pista',
  },
  scoreLabel: 'puntos',
};

export default es;
