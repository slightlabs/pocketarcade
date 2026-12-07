import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Corre contra tres rivales entre el tráfico para ganar la copa. Tres circuitos, tres nitros en cada uno.',
  controls: { touch: 'Arrastra en cualquier sitio para girar, toca Nitro para acelerar', keyboard: '← → giran, Espacio o ↑ para el nitro' },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: 'Rivales más lentos, poco tráfico' },
    normal: { hint: 'Una carrera igualada' },
    hard: { hint: 'Rivales rápidos, mucho tráfico' },
  },
};

export default es;
