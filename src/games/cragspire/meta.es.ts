import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Escala una aguja de 800 metros, saliente a saliente, por laderas, cuevas heladas, una cresta azotada por la tormenta y una corona de ascuas. Esquiva pinchos, murciélagos y chorros de fuego, resiste el viento y enciende hogueras para guardar tu ascenso; cambia gemas por doble salto, impulso, planeo y corazones.',
  controls: {
    touch: '◀ ▶ para moverte, Saltar para saltar (mantén para subir más o planear), Impulso cuando lo tengas',
    keyboard: 'Las flechas mueven, Arriba o Espacio saltan, Abajo da impulso, E abre el mercader de la hoguera',
  },
  scoreLabel: 'puntos',
  padAction: 'Saltar',
  padAction2: 'Impulso',
  choices: {
    easy: { hint: 'Salientes anchos, menos peligros' },
    normal: { hint: 'La escalada honesta' },
    hard: { hint: 'Salientes estrechos, más peligros' },
  },
};

export default es;
