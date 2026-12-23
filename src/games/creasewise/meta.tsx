import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'creasewise',
  category: 'puzzle',
  title: 'Creasewise',
  description: 'Fold a printed sheet of paper until the view from above matches the picture. Drag from an edge across a crease and that part flips over, showing the backs of its squares, so every fold stacks, mirrors and hides symbols. The paper is thin enough to see what is printed on the other side. Thirty sheets from a two-square strip to six-by-six puzzles, each with a par, undo, reset and a hint when you are stuck. Saves as you go.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Drag from a square across a crease to fold everything from that edge over',
    keyboard: 'Arrows move the cursor; Space then an arrow folds; Q undoes, E hints',
  },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
