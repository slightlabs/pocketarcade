import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'tumbledie',
  category: 'iq',
  also: ['puzzle'],
  long: true,
  title: 'Tumbledie',
  description: 'Roll a die over the board so that the right number lands face up on each goal. Plan the turns before you make them. Thirty levels and an endless mode.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a square next to the die', keyboard: 'Arrows roll' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#1e3a5f" />
      <path d="M60 14 L88 28 L60 42 L32 28 Z" fill="#fff" />
      <path d="M32 28 L60 42 V72 L32 58 Z" fill="#cbd5e1" />
      <path d="M88 28 L60 42 V72 L88 58 Z" fill="#94a3b8" />
      <circle cx="60" cy="28" r="5" fill="#dc2626" />
      <circle cx="40" cy="42" r="3.5" fill="#1e293b" /><circle cx="52" cy="58" r="3.5" fill="#1e293b" />
      <circle cx="68" cy="60" r="3" fill="#1e293b" /><circle cx="74" cy="50" r="3" fill="#1e293b" /><circle cx="80" cy="40" r="3" fill="#1e293b" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
