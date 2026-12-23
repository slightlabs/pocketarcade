import { opponent, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'checkers',
  category: 'board',
  also: ['versus'],
  title: 'Checkers',
  description: 'Jump your opponent’s pieces diagonally and crown your own as kings. Captures are compulsory.',
  width: 360,
  height: 500,
  controls: { touch: 'Tap a piece, then where it goes (each hop of a multi-jump)', keyboard: 'Arrows move, Space picks a piece and its squares, 0 cancels' },
  input: { track: true, noTap: true },
  variants: opponent('Makes mistakes', 'Thinks four moves ahead', 'Thinks six moves ahead'),
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
