import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'cubefold',
  category: 'iq',
  also: ['puzzle'],
  long: true,
  title: 'Cubefold',
  description: 'Some faces of a paper cube are missing. Put each symbol on the flat net, the right way up, so that it folds into the cube shown. Thirty levels and an endless mode.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a blank square, tap a symbol, then Turn it', keyboard: 'Arrows move, Space presses' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#0f3d3e" />
      <path d="M60 8 L90 23 L60 38 L30 23 Z" fill="#fef3c7" />
      <path d="M30 23 L60 38 V72 L30 57 Z" fill="#fcd34d" />
      <path d="M90 23 L60 38 V72 L90 57 Z" fill="#d97706" />
      <path d="M45 40 v16 m-6 -13 l6 -3 6 9" stroke="#b91c1c" strokeWidth="3" fill="none" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
