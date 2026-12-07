import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Nada por las profundidades, come orbes brillantes y no te enredes con la cola.',
  controls: { touch: 'Arrastra en cualquier sitio: Glowtail nada hacia tu dedo', keyboard: '← → para girar, o apunta con el ratón' },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: 'Más lenta, y los bordes dan la vuelta' },
    normal: { hint: 'Acelera a medida que creces' },
    hard: { hint: 'Rápida desde el principio' },
  },
};

export default es;
