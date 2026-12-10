import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Una carrera de torneos de tiro con arco. Mantén para tensar, arrastra para apuntar, quédate quieto para contener el aliento y suelta con el arco tenso. Lee el viento en las banderas y adelántate a las dianas móviles. Ocho torneos, de la Feria del Pueblo a la Final Real, cuatro tandas contra tres rivales. Los premios compran un arco más firme, mejores flechas y más aliento. Se guarda solo.',
  controls: {
    touch: 'Mantén pulsado para tensar, arrastra para apuntar y suelta para tirar',
    keyboard: 'Mantén Espacio para tensar, las flechas apuntan, Q contiene el aliento, suelta Espacio para tirar',
  },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: 'Arco más firme, rivales más suaves' },
    normal: { hint: 'Un torneo justo' },
    hard: { hint: 'Más vaivén, rivales más certeros' },
  },
};

export default es;
