import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'rulesmith',
  category: 'iq',
  also: ['brain'],
  long: true,
  title: 'Rulesmith',
  description: 'A secret rule lights the lamp. Build figures to test your ideas, work out the rule, then sort six new figures to prove it. Thirty levels and an endless mode.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap to change the figure, then Test', keyboard: 'Arrows move, Space presses' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#241610" />
      <rect x="14" y="60" width="92" height="6" fill="#7c4a1e" />
      <circle cx="34" cy="46" r="12" fill="#38bdf8" />
      <rect x="54" y="34" width="22" height="24" fill="none" stroke="#a3e635" strokeWidth="3" />
      <circle cx="94" cy="24" r="10" fill="#22c55e" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
