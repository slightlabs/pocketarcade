import { opponent, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'four-row',
  category: 'board',
  also: ['versus'],
  title: 'Four in a Row',
  description: 'Drop discs and line up four before your opponent does. Beat the computer game after game, or play a friend.',
  width: 360,
  height: 480,
  controls: { touch: 'Tap a column to drop a disc', keyboard: '← → pick a column, Space drops (or 1–7)' },
  input: { track: true, noTap: true },
  variants: opponent('A relaxed computer', 'Thinks a few moves ahead', 'Thinks six moves ahead'),
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
