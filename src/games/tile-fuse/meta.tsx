import { C, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'tile-fuse',
  category: 'puzzle',
  title: 'Tile Fuse',
  description: 'Slide the board, fuse matching tiles, climb the levels. Reach the goal tile, then keep going.',
  width: 480,
  height: 560,
  controls: { touch: 'Swipe or use the arrow pad · tap Undo to take back a move', keyboard: 'Arrow keys or WASD · Backspace or 0 undoes' },
  input: { swipe: true, dpad: true, track: true, noTap: true },
  variants: {
    label: 'Board',
    default: '5',
    choices: [
      { id: '4', label: '4×4', hint: 'Tight board, goal tile 11' },
      { id: '5', label: '5×5', hint: 'The classic board, goal tile 12' },
      { id: '6', label: '6×6', hint: 'Roomy and relaxed, goal tile 13' },
    ],
  },
  scoreLabel: 'points',
  preview: svg(
    <>
      {[0, 1, 2, 3, 4].map((r) =>
        [0, 1, 2, 3, 4].map((c) => (
          <rect key={`${r}-${c}`} x={35 + c * 10.5} y={14 + r * 10.5} width="9" height="9" rx="1.5" fill={C.panel} />
        )),
      )}
      <rect x="35" y="14" width="9" height="9" rx="1.5" fill="#1e3a6e" />
      <rect x="45.5" y="14" width="9" height="9" rx="1.5" fill="#1e3a6e" />
      <rect x="56" y="24.5" width="9" height="9" rx="1.5" fill={C.teal} />
      <rect x="66.5" y="35" width="9" height="9" rx="1.5" fill={C.cyan} />
      <rect x="77" y="45.5" width="9" height="9" rx="1.5" fill={C.amber} />
      <rect x="45.5" y="56" width="9" height="9" rx="1.5" fill="#2b5a9e" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
