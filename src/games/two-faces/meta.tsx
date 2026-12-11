import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'two-faces',
  category: 'iq',
  also: ['puzzle'],
  long: true,
  title: 'Two Faces',
  description: 'Some islanders always tell the truth and the rest always lie. Read what they say about each other and give everyone the right mask. Thirty levels and an endless mode.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a mask to change it, then Check', keyboard: 'Arrows move, Space presses, 1–7 change a mask' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#0a2238" />
      <path d="M60 12 A28 28 0 0 0 60 68 Z" fill="#2563eb" />
      <path d="M60 12 A28 28 0 0 1 60 68 Z" fill="#dc2626" />
      <circle cx="48" cy="34" r="4" fill="#fff" />
      <path d="M67 31 l11 5 M42 50 q9 8 18 6 M62 56 l6 -5 6 5 6 -5" stroke="#fff" strokeWidth="3" fill="none" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
