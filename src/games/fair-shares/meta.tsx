import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'fair-shares',
  category: 'maths',
  also: ['kids'],
  long: true,
  title: 'Fair Shares',
  description: 'Share the treats so that every friend gets the same, and give the dog what is left over. Dividing you can see. For ages 7 to 8.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap to give treats, then Done', keyboard: 'Arrows move, Space presses' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#6b21a8" />
      <circle cx="30" cy="42" r="20" fill="#fff" /><circle cx="90" cy="42" r="20" fill="#fff" />
      <circle cx="23" cy="37" r="6" fill="#d97706" /><circle cx="37" cy="37" r="6" fill="#d97706" /><circle cx="30" cy="50" r="6" fill="#d97706" />
      <circle cx="83" cy="37" r="6" fill="#d97706" /><circle cx="97" cy="37" r="6" fill="#d97706" /><circle cx="90" cy="50" r="6" fill="#d97706" />
      <circle cx="60" cy="18" r="6" fill="#f0abfc" /><path d="M53 42 h14 M53 49 h14" stroke="#f0abfc" strokeWidth="4" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
