import type { MetaText } from '../../registry/kit';
import { opponentEs } from '../../registry/kit.es';

/** Spanish text for this game's card and start screen; loaded only when Spanish is in use. */
const es: MetaText = {
  title: 'Hockey de aire',
  description: 'Desliza tu mazo, rebota el disco en las bandas y marca al portero. Gana quien llega a siete; dos personas pueden compartir pantalla.',
  controls: { touch: 'Arrastra tu mazo en tu mitad (2J: cada jugador en un extremo)', keyboard: 'Flechas para mover el mazo' },
  scoreLabel: 'puntos',
  ...opponentEs('Lento y tira recto', 'Busca la esquina libre', 'Rápido, lee tus tiros y juega a la banda'),
};

export default es;
