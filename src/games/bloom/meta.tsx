import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'bloom',
  category: 'strategy',
  also: ['board'],
  title: 'Bloom',
  description: 'Plant seeds and let the garden grow your way. Outgrow the computer to win.',
  width: 360,
  height: 600,
  controls: { touch: 'Tap soil to preview, tap again to plant', keyboard: 'Arrows move, Space plants, 0 undoes' },
  input: { track: true, noTap: true },
  variants: difficulty('A relaxed gardener', 'Plans each round', 'Thinks a round ahead'),
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
