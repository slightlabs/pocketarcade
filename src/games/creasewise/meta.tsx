import { svg, type GameMeta } from '../../registry/kit';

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
  preview: svg(
    <>
      <rect width="120" height="80" fill="#c7d2fe" />
      <rect x="22" y="18" width="44" height="44" fill="#fdf6e3" />
      <path d="M66 18h22l-22 22z" fill="#f1e5c4" />
      <path d="M66 18v44h22V18z" fill="#fdf6e3" opacity="0.5" />
      <circle cx="44" cy="40" r="9" fill="#dc2626" />
      <path d="M77 30l6 10h-12z" fill="#2563eb" opacity="0.5" />
      <path d="M66 14v52" stroke="#4f46e5" strokeWidth="2" strokeDasharray="3 3" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
