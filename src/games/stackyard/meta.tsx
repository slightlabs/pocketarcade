import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'stackyard',
  category: 'iq',
  also: ['puzzle'],
  long: true,
  title: 'Stackyard',
  description: 'The ship takes containers in order: 1, 2, 3. They are stacked in a muddle. Dig out the next one in as few lifts as you can. Thirty levels and an endless mode.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a stack to lift, tap another to set down', keyboard: 'Arrows choose, Space lifts' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#0f4c5c" />
      <rect x="10" y="52" width="30" height="20" fill="#dc2626" /><rect x="10" y="30" width="30" height="20" fill="#f59e0b" />
      <rect x="45" y="52" width="30" height="20" fill="#16a34a" /><rect x="80" y="52" width="30" height="20" fill="#7c3aed" />
      <rect x="80" y="30" width="30" height="20" fill="#2563eb" />
      <path d="M0 10 H120 M60 10 V24" stroke="#fde047" strokeWidth="4" /><rect x="45" y="24" width="30" height="18" fill="#ec4899" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
