import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'mahjong',
  category: 'cards',
  daily: true,
  title: 'Mahjong',
  description: 'Match pairs of free tiles to clear the stack. Every deal can be solved.',
  width: 360,
  height: 600,
  controls: { touch: 'Tap two matching free tiles', keyboard: '← → pick a free tile, Space selects, ↑ hint, ↓ undo, 0 shuffles' },
  input: { track: true, noTap: true },
  variants: difficulty('72 tiles', '108 tiles', '136 tiles'),
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
