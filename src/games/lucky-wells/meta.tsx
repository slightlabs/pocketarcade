import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'lucky-wells',
  category: 'iq',
  also: ['brain'],
  long: true,
  title: 'Lucky Wells',
  description: 'Some wells give up a coin more often than others, and you only have so many buckets. Try them all, or stick with the best so far? Thirty levels and an endless mode.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a well to lower a bucket', keyboard: 'Arrows choose, Space lowers' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#3f6212" />
      <rect x="34" y="44" width="52" height="28" rx="4" fill="#a8a29e" />
      <ellipse cx="60" cy="45" rx="26" ry="8" fill="#1c1917" />
      <path d="M36 44 V20 M84 44 V20 M28 22 L60 6 L92 22 Z" stroke="#78350f" strokeWidth="5" fill="#b45309" />
      <circle cx="60" cy="38" r="9" fill="#fde047" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
