import { opponent, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'dots-boxes',
  category: 'versus',
  also: ['board'],
  title: 'Dots & Boxes',
  description: 'Take turns joining dots. Close a box to claim it and move again; whoever owns more boxes wins.',
  width: 360,
  height: 480,
  controls: { touch: 'Tap between two dots to draw a line', keyboard: 'Arrows pick a line, Space draws it' },
  input: { track: true, noTap: true },
  variants: opponent('Sometimes gives boxes away', 'Plays safe and takes what it can', 'Knows how to win the endgame chains'),
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
