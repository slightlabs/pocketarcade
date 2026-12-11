import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'ballpark',
  category: 'iq',
  also: ['brain'],
  long: true,
  title: 'Ballpark',
  description: 'How many, how long, how much? Judge by eye and set a range you are sure of. Narrow is worth more, but wrong is worth nothing. Thirty levels and an endless mode.',
  width: 360,
  height: 640,
  controls: { touch: 'Drag the two ends of the range, then Lock in', keyboard: 'Arrows move, Space presses' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#7c2d12" />
      <circle cx="24" cy="20" r="5" fill="#fed7aa" /><circle cx="44" cy="30" r="5" fill="#fed7aa" /><circle cx="62" cy="16" r="5" fill="#fed7aa" /><circle cx="80" cy="28" r="5" fill="#fed7aa" /><circle cx="98" cy="18" r="5" fill="#fed7aa" /><circle cx="32" cy="42" r="5" fill="#fed7aa" /><circle cx="70" cy="44" r="5" fill="#fed7aa" />
      <path d="M12 64 H108" stroke="#fdba74" strokeWidth="4" /><path d="M42 64 H78" stroke="#fde047" strokeWidth="8" />
      <circle cx="42" cy="64" r="8" fill="#fff" /><circle cx="78" cy="64" r="8" fill="#fff" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
