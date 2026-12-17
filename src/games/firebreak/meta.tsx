import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'firebreak',
  category: 'strategy',
  long: true,
  title: 'Firebreak',
  description: 'Hold back a wildfire that follows strict rules. See exactly what will catch next, read the wind, and spend a few points of work on breaks, water and planes before the houses burn.',
  width: 360,
  height: 640,
  controls: { touch: 'Pick Dig, Douse or Plane, then tap a square; End turn', keyboard: 'Arrows move, Space presses, Q/E jump between buttons, 0 levels' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#8fae4e" />
      <path d="M54 0h12v80H54z" fill="#a27a4c" />
      <g fill="#2f6b3a"><circle cx="78" cy="18" r="9" /><circle cx="92" cy="26" r="10" /><circle cx="106" cy="14" r="9" /></g>
      <path d="M80 54h28v18H80z" fill="#f1f5f9" />
      <path d="M75 55l19-17 19 17z" fill="#b91c1c" />
      <g><path d="M22 8q20 22 0 36Q2 30 22 8z" fill="#dc2626" /><path d="M22 20q11 14 0 22-11-8 0-22z" fill="#fde047" /><path d="M38 34q18 20 0 34-18-14 0-34z" fill="#dc2626" /><path d="M38 46q10 12 0 20-10-8 0-20z" fill="#fde047" /><path d="M14 50q12 14 0 24-12-10 0-24z" fill="#f97316" /></g>
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
