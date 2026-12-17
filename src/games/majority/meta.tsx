import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'majority',
  category: 'strategy',
  long: true,
  title: 'Majority',
  description: 'Run an election campaign on a tight budget. Rally in the close districts, court the voters who decide them, and take more than half of the seats, not just the most votes.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a district, then Rally or Canvass; tap a group to advertise; End the week', keyboard: 'Arrows move, Space presses, Q/E jump between buttons, 0 levels' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#26365f" />
      <g fill="#1d4ed8"><rect x="8" y="22" width="24" height="18" rx="3" /><rect x="35" y="22" width="24" height="18" rx="3" /><rect x="62" y="43" width="24" height="18" rx="3" /><rect x="8" y="43" width="24" height="18" rx="3" /><rect x="89" y="22" width="24" height="18" rx="3" /></g>
      <g fill="#b91c1c"><rect x="62" y="22" width="24" height="18" rx="3" /><rect x="35" y="43" width="24" height="18" rx="3" /><rect x="89" y="43" width="24" height="18" rx="3" /></g>
      <path d="M8 8h62v8H8z" fill="#2563eb" />
      <path d="M70 8h43v8H70z" fill="#dc2626" />
      <path d="M60 4v16" stroke="#fff" strokeWidth="2.5" />
      <path d="M40 66h40v12H40z" fill="#e2e8f0" />
      <path d="M52 69h16" stroke="#0f172a" strokeWidth="3" />
      <path d="M54 52h13v16H54z" fill="#fff" stroke="#0f172a" strokeWidth="1.5" />
      <path d="M57 60l3 3 5-7" stroke="#16a34a" strokeWidth="2.5" fill="none" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
