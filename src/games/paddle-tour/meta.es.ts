import type { MetaText } from '../../registry/kit';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  description: 'Una gira de pala y pelota contra ocho rivales, uno por set: una novata de pala ancha, un muro, una velocista, un profesor del efecto y por fin la Campeona. Mueve la pala al golpear para curvar la bola y encadena cinco devoluciones para cargar un remate. Si pierdes un set, se acaba la gira.',
  controls: { touch: 'Arrastra para mover tu pala', keyboard: '← → o A D para moverte' },
  scoreLabel: 'puntos',
  choices: {
    easy: { hint: 'Un rival que perdona' },
    normal: { hint: 'La CPU mejora en cada set' },
    hard: { hint: 'Una CPU afilada desde el primer saque' },
  },
};

export default es;
