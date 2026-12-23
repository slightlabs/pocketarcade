import { opponent, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'backgammon',
  category: 'board',
  also: ['versus'],
  title: 'Backgammon',
  description: 'Roll the dice and race your fifteen checkers home, hitting blots and building blocks on the way. Gammons count double.',
  width: 360,
  height: 556,
  controls: { touch: 'Roll, tap a ringed checker, then a dot (or the tray to bear off); Undo and Done', keyboard: 'Arrows pick a point, Space selects/moves, 1 rolls or ends the turn, 0 undoes' },
  input: { track: true, noTap: true },
  variants: opponent('Makes mistakes', 'Plays sensibly', 'Weighs every shot at its blots'),
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
