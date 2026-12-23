import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'block-drop',
  category: 'arcade',
  title: 'Block Drop',
  description: 'The classic falling-block game. Stack tetrominoes, clear lines and survive the ever-faster drop.',
  width: 480,
  height: 640,
  controls: {
    touch: 'Swipe to move, swipe up to rotate, tap to hard drop · tap HOLD to stash a piece',
    keyboard: '← → move, ↑ rotate, ↓ soft drop, Space hard drop, Q hold, E rotate back',
  },
  input: { swipe: true, dpad: true, track: true, noTap: true },
  variants: difficulty('Slower fall, more time to think', 'The classic pace', 'Pieces fall faster'),
  realTime: true,
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
