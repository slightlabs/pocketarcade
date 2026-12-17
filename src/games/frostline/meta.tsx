import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'frostline',
  category: 'strategy',
  long: true,
  title: 'Frostline',
  description: 'A winter campaign where supply wins battles. Move infantry, tanks and guns to take the towns, keep every unit joined to its depot, and drive round the enemy to cut off theirs.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a unit, a marked hex, then an enemy twice; End turn', keyboard: 'Arrows move, Space presses, Q/E jump between buttons, 0 levels' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#33475b" />
      <path d="M0 44Q30 30 60 42T120 34V80H0z" fill="#cbd9ea" />
      <path d="M0 44Q30 30 60 42T120 34V0H0z" fill="#e3c9c4" />
      <path d="M18 18l7 13H11zM28 24l6 11H22zM98 60l7 13H91z" fill="#3f7055" />
      <path d="M60 10l3 7h7l-6 4 2 7-6-4-6 4 2-7-6-4h7z" fill="#b91c1c" />
      <g stroke="#fff" strokeWidth="1.5"><rect x="26" y="50" width="24" height="18" rx="3" fill="#1d4ed8" /><rect x="70" y="48" width="24" height="18" rx="3" fill="#1d4ed8" /><rect x="76" y="16" width="24" height="18" rx="3" fill="#b91c1c" /></g>
      <path d="M38 54l5 5-5 5-5-5zM80 52h4v10h-4zM88 21l5 5-5 5-5-5z" fill="#fff" />
      <path d="M42 48Q60 20 72 24" stroke="#fde047" strokeWidth="3" fill="none" strokeDasharray="4 3" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
