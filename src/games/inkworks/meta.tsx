import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'inkworks',
  category: 'iq',
  also: ['puzzle'],
  long: true,
  title: 'Inkworks',
  description: 'Stamp after stamp goes through your machines. Put them in the right order, so that every picture going in comes out as shown. Thirty levels and an endless mode.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap machines to line them up, then Run', keyboard: 'Arrows move, Space presses' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#312e81" />
      <path d="M14 26 h12 v12 h12 v12 H14 Z" fill="#fde68a" />
      <rect x="50" y="24" width="22" height="30" rx="4" fill="#6366f1" />
      <path d="M55 39 h12 m-4 -5 l5 5 -5 5" stroke="#fff" strokeWidth="3" fill="none" />
      <path d="M106 26 h-12 v12 h-12 v12 h24 Z" fill="#fca5a5" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
