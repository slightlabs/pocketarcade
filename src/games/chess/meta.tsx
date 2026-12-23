import { opponent, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'chess',
  category: 'board',
  also: ['versus'],
  title: 'Chess',
  description: 'The full game: castling, en passant, promotion, checkmate and every draw rule. Against the computer or a friend.',
  width: 360,
  height: 520,
  controls: { touch: 'Tap a piece, then a highlighted square', keyboard: 'Arrows move, Space picks a piece and its square, 0 cancels, 1–4 choose a promotion' },
  input: { track: true, noTap: true },
  variants: opponent('A beginner', 'Looks two moves ahead', 'Looks three moves ahead, plus captures'),
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
