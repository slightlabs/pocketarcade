import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'guest-list',
  category: 'iq',
  also: ['brain'],
  long: true,
  title: 'Guest List',
  description: 'Meet the guests at the door, then greet each one by name at the party and bring them what they asked for. Thirty levels and an endless mode.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap the right name, then the right treat', keyboard: 'Arrows choose, Space presses' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#4c1d95" />
      <circle cx="38" cy="38" r="15" fill="#f2c9a1" />
      <path d="M22 38 a16 16 0 0 1 32 0 q-16 -14 -32 0" fill="#7c2d12" />
      <path d="M18 80 q20 -34 40 0 z" fill="#f472b6" />
      <rect x="64" y="26" width="46" height="26" rx="6" fill="#fff" />
      <path d="M70 36 h34 M70 43 h22" stroke="#4c1d95" strokeWidth="3" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
