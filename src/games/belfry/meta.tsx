import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'belfry',
  category: 'puzzle',
  long: true,
  title: 'Belfry',
  description: 'Ring the changes on a tower of bells. Each change swaps neighbouring bells, and no bell may move more than one place, just as real bells ring. Ring from rounds to a named row, such as Queens, Tittums or Backrounds, in as few changes as you can. Later peals keep the treble at the front, or make it move every change. Hear each row ring out and watch the bells\' paths trace across the chart. Twenty-four peals on four to eight bells, with an exact par for each. Saves as you go.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Tap between two bells to swap them, then Ring; Undo steps back, Tip shows a good change',
    keyboard: 'Digits pick a pair (1 is bells one and two), arrows pick and Up or Down marks, Space rings, 0 undo, E tip, Q peals',
  },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
