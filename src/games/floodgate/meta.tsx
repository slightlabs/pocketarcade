import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'floodgate',
  category: 'strategy',
  also: ['sim'],
  long: true,
  title: 'Floodgate',
  description: 'Run the dams on a river through a wet season. Watch the forecast, let water out in time to make room for storms, never more than the towns can take, and still save enough for summer.',
  width: 360,
  height: 640,
  controls: { touch: 'Press − and + to set each gate, then Next day', keyboard: 'Arrows move, Space presses, Q/E jump between buttons, 0 levels' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#4d7c3a" />
      <path d="M0 8h120v30H0z" fill="#0ea5e9" />
      <path d="M0 14q15-6 30 0t30 0 30 0 30 0" stroke="#bae6fd" strokeWidth="2" fill="none" />
      <path d="M0 34h120v12H0z" fill="#94a3b8" />
      <path d="M46 30h28v22H46z" fill="#475569" />
      <path d="M50 46h20l8 34H42z" fill="#38bdf8" />
      <g fill="#f1f5f9"><path d="M12 62h14v11H12zM94 60h14v11H94z" /></g>
      <path d="M9 63l10-9 10 9zM91 61l10-9 10 9z" fill="#b45309" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
