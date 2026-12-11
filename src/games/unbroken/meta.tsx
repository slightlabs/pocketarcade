import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'unbroken',
  category: 'iq',
  also: ['puzzle'],
  long: true,
  title: 'Unbroken',
  description: 'Draw the whole figure in one stroke, without lifting your finger or going over a line again. Then come one-way lines, and lines you must draw twice. Thirty levels and an endless mode.',
  width: 360,
  height: 640,
  controls: { touch: 'Drag or tap from dot to dot', keyboard: 'Arrows move, Space draws' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#0c4a6e" />
      <path d="M36 66 L36 34 L60 12 L84 34 L84 66 L36 34 L84 34 L36 66 L84 66" stroke="#7dd3fc" strokeWidth="5" fill="none" strokeLinejoin="round" />
      <path d="M36 66 L36 34 L60 12 L84 34" stroke="#fde047" strokeWidth="5" fill="none" strokeLinejoin="round" />
      <circle cx="36" cy="66" r="6" fill="#fff" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
