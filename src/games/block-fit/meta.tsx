import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'block-fit',
  category: 'puzzle',
  title: 'Block Fit',
  description: 'Drag shapes onto the board. Fill a row or column to clear it.',
  width: 360,
  height: 600,
  controls: { touch: 'Drag a shape onto the board', keyboard: 'Arrows move, Space places (or switches shape)' },
  input: { track: true, noTap: true },
  variants: difficulty('More small shapes', 'A fair mix', 'More big shapes'),
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
