import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'field-day',
  category: 'maths',
  also: ['kids'],
  long: true,
  title: 'Field Day',
  description: 'Fence a farm into fields, each just as big as its sign says. Times tables you can see and draw. For ages 7 to 8.',
  width: 360,
  height: 640,
  controls: { touch: 'Drag a field round each sign', keyboard: 'Arrows move, Space marks two corners' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#3f6b1f" />
      <rect x="12" y="10" width="56" height="36" rx="4" fill="#fde68a" stroke="#78350f" strokeWidth="3" />
      <rect x="72" y="10" width="36" height="60" rx="4" fill="#fecaca" stroke="#78350f" strokeWidth="3" />
      <rect x="12" y="50" width="56" height="20" rx="4" fill="#bbf7d0" stroke="#78350f" strokeWidth="3" />
      <text x="40" y="35" fontSize="20" fontWeight="bold" textAnchor="middle" fill="#451a03">6</text>
      <text x="90" y="47" fontSize="20" fontWeight="bold" textAnchor="middle" fill="#451a03">8</text>
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
