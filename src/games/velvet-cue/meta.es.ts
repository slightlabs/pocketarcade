import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Billar de bola ocho subiendo una escalera de siete rivales, cada uno más hábil que el anterior. Al mejor de tres mesas, con física real y faltas. Se guarda tras cada tiro.',
  controls: {
    touch: 'Arrastra en la mesa para apuntar, desliza la barra de fuerza y suelta para tirar; arrastra la blanca cuando esté en mano',
    keyboard: 'Izquierda/Derecha apuntan, Arriba/Abajo fuerza, Espacio tira',
  },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: 'Los rivales fallan más' },
    normal: { hint: 'La escalera completa' },
    hard: { hint: 'Los rivales casi nunca fallan' },
  },
};

export default es;
