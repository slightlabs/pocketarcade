import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'switchback',
  category: 'iq',
  also: ['brain'],
  long: true,
  title: 'Switchback',
  description: 'Send each wagon down the right track. Nobody tells you the rule, and it changes without warning: notice, drop the old one and find the new one. Thirty levels and an endless mode.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a track', keyboard: 'Arrows choose, Space sends' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#365314" />
      <path d="M60 0 V28 L24 80 M60 28 V80 M60 28 L96 80" stroke="#d6d3d1" strokeWidth="7" fill="none" />
      <rect x="44" y="10" width="32" height="22" rx="4" fill="#dc2626" />
      <circle cx="52" cy="34" r="5" fill="#1c1917" /><circle cx="68" cy="34" r="5" fill="#1c1917" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
