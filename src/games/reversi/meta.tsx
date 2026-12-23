import { opponent, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'reversi',
  category: 'board',
  also: ['versus'],
  title: 'Reversi',
  description: 'Trap your opponent’s discs between yours to flip them. Most discs when the board fills wins.',
  width: 360,
  height: 500,
  controls: { touch: 'Tap a square to place a disc', keyboard: 'Arrows move, Space places' },
  input: { track: true, noTap: true },
  variants: opponent('Grabs the most discs', 'Thinks two moves ahead', 'Thinks four moves ahead'),
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
