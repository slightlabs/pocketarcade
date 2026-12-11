import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'frog-hop',
  category: 'maths',
  also: ['kids'],
  long: true,
  title: 'Frog Hop',
  description: 'Help the frog catch the fly! Hop along a number line in ones, tens and hundreds, and dodge the crocodiles. For ages 7 to 8.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a hop', keyboard: 'Arrows choose, Space hops' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#0e7490" />
      <path d="M6 58 H114" stroke="#fff" strokeWidth="4" />
      <path d="M20 52 v12 M47 52 v12 M74 52 v12 M101 52 v12" stroke="#fff" strokeWidth="3" />
      <path d="M20 52 q13 -44 27 0 M47 52 q13 -44 27 0" stroke="#bef264" strokeWidth="3" fill="none" strokeDasharray="5 4" />
      <circle cx="74" cy="44" r="10" fill="#4ade80" /><circle cx="69" cy="35" r="4" fill="#fff" /><circle cx="79" cy="35" r="4" fill="#fff" /><circle cx="69" cy="35" r="2" fill="#111" /><circle cx="79" cy="35" r="2" fill="#111" />
      <circle cx="101" cy="36" r="4" fill="#111827" /><ellipse cx="101" cy="31" rx="7" ry="3" fill="#e0f2fe" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
