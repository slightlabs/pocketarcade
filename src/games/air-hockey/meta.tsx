import { opponent, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'air-hockey',
  category: 'sports',
  also: ['versus'],
  title: 'Air Hockey',
  description: 'Slide your mallet, bank the puck off the rails and score past the keeper. First to seven; two players can share one screen.',
  width: 360,
  height: 600,
  controls: { touch: 'Drag your mallet in your half (2P: one player at each end)', keyboard: 'Arrow keys move your mallet' },
  input: { track: true, multitouch: true, noTap: true },
  variants: opponent('Slow and shoots straight', 'Picks the open corner', 'Quick, reads your shots and banks off the rails'),
  realTime: true,
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
