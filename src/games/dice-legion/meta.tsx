import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'dice-legion',
  category: 'strategy',
  long: true,
  title: 'Dice Legion',
  description: 'Conquer a hex country with handfuls of dice. Read the odds, pick your few attacks, join your lands together to earn more dice, and call them to where the next blow will fall.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap your land, then a neighbour to attack; Rally; End turn', keyboard: 'Arrows move, Space presses, Q/E jump between buttons, 0 levels' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#0a1c2a" />
      <path d="M20 12l24-6 18 12-4 22-26 6-18-14z" fill="#3b82f6" />
      <path d="M64 18l26-12 18 16-8 18-38 0z" fill="#ef4444" />
      <path d="M34 48l26-6 40 0 6 18-28 14-36-6z" fill="#eab308" />
      <g fill="#f8fafc" stroke="#1d4ed8" strokeWidth="2"><rect x="26" y="16" width="16" height="16" rx="3" /></g>
      <rect x="76" y="16" width="16" height="16" rx="3" fill="#f8fafc" stroke="#b91c1c" strokeWidth="2" />
      <g fill="#111827"><circle cx="30" cy="20" r="1.8" /><circle cx="38" cy="28" r="1.8" /><circle cx="30" cy="28" r="1.8" /><circle cx="38" cy="20" r="1.8" /><circle cx="34" cy="24" r="1.8" /><circle cx="80" cy="20" r="1.8" /><circle cx="88" cy="28" r="1.8" /></g>
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
