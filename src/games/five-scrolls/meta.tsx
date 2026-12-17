import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'five-scrolls',
  category: 'strategy',
  also: ['board'],
  long: true,
  title: 'Five Scrolls',
  description: 'A quick duel on a small board where the moves change hands. Every scroll you use goes to your rival next, so think about what you are giving away.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a scroll, a piece, then a lit square', keyboard: 'Arrows move, Space presses, Q/E jump between buttons, 0 levels' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#4a2c3d" />
      <path d="M8 8h64v64H8z" fill="#eedcb3" stroke="#5b3a1e" strokeWidth="3" />
      <path d="M8 24h64M8 40h64M8 56h64M24 8v64M40 8v64M56 8v64" stroke="#b08d57" strokeWidth="1.5" />
      <circle cx="32" cy="16" r="6" fill="#c2410c" stroke="#fff" strokeWidth="1.5" /><circle cx="48" cy="32" r="6" fill="#c2410c" stroke="#fff" strokeWidth="1.5" /><circle cx="32" cy="48" r="6" fill="#1d4ed8" stroke="#fff" strokeWidth="1.5" /><circle cx="48" cy="64" r="7" fill="#1d4ed8" stroke="#fde047" strokeWidth="2.5" />
      <g stroke="#7c5a2c" strokeWidth="2"><path d="M82 8h30v30H82zM82 42h30v30H82z" fill="#f5e9cf" /></g>
      <path d="M94 20h6v6h-6zM94 54h6v6h-6z" fill="#292524" />
      <path d="M86 12h6v6h-6zM102 12h6v6h-6zM94 29h6v6h-6z" fill="#c2410c" />
      <path d="M94 46h6v6h-6zM86 54h6v6h-6zM102 54h6v6h-6z" fill="#1d4ed8" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
