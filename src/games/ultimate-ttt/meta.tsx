import { opponent, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'ultimate-ttt',
  category: 'versus',
  also: ['board'],
  title: 'Ultimate Tic-Tac-Toe',
  description: 'Nine games of noughts and crosses in one. Where you play decides where your opponent must play next.',
  width: 360,
  height: 480,
  controls: { touch: 'Tap a square in a glowing board', keyboard: 'Arrows move, Space plays' },
  input: { track: true, noTap: true },
  variants: opponent('Makes mistakes', 'Looks a few moves ahead', 'Looks further ahead'),
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
