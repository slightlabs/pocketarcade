import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'alibi',
  category: 'iq',
  also: ['puzzle'],
  long: true,
  title: 'Alibi',
  description: 'The diamond is gone. Read what everyone saw, work out who was where, when and with what, then name the thief. Thirty levels and an endless mode.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a square, tap what goes there, pick a thief, then Accuse', keyboard: 'Arrows move, Space presses' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#3b1d2e" />
      <path d="M60 14 L80 30 L60 62 L40 30 Z" fill="#7dd3fc" />
      <path d="M40 30 H80 M60 14 L52 30 L60 62 L68 30 Z" stroke="#e0f2fe" strokeWidth="2" fill="none" />
      <circle cx="84" cy="50" r="15" fill="none" stroke="#fbbf24" strokeWidth="5" />
      <path d="M95 61 L108 74" stroke="#fbbf24" strokeWidth="6" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
