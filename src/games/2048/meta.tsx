import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: '2048',
  category: 'puzzle',
  title: '2048',
  description: 'The classic number puzzle. Slide the board, merge matching tiles, and build the 2048 tile. Bigger boards for bigger scores.',
  width: 480,
  height: 560,
  controls: { touch: 'Swipe or use the arrow pad · tap Undo to take back a move', keyboard: 'Arrow keys or WASD · Backspace or 0 undoes' },
  input: { swipe: true, dpad: true, track: true, noTap: true },
  variants: {
    label: 'Board',
    default: '4',
    choices: [
      { id: '4', label: '4×4', hint: 'The classic board' },
      { id: '5', label: '5×5', hint: 'More room to plan' },
      { id: '6', label: '6×6', hint: 'The big board, bigger scores' },
    ],
  },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
