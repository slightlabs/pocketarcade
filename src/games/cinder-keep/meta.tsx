import { difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'cinder-keep',
  category: 'strategy',
  long: true,
  title: 'Cinder Keep',
  description: 'Hold a castle for ten nights. Fight beside your towers in the dark, then spend the day on walls, towers and your hero. Saves each dawn.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Drag anywhere to move your hero, who strikes on their own; tap Burst for an ember blast; tap buttons by day',
    keyboard: 'Arrows move, Space bursts; by day arrows pick a button and Space presses it',
  },
  input: { track: true, noTap: true },
  stages: 10,
  variants: difficulty('Smaller, softer warbands', 'The full siege', 'Bigger, tougher warbands'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect x="0" y="0" width="120" height="80" fill="#101a2e" />
      <circle cx="60" cy="40" r="32" fill="#4a5f30" />
      <circle cx="60" cy="40" r="30" fill="#27341c" />
      <polygon points="60,18 76,24 82,40 76,56 60,62 44,56 38,40 44,24" fill="none" stroke="#a8a29e" strokeWidth="4" />
      <circle cx="60" cy="40" r="8" fill="#b91c1c" stroke="#d6d3d1" strokeWidth="2" />
      <circle cx="60" cy="40" r="22" fill="#fb923c" opacity="0.15" />
      <circle cx="76" cy="56" r="4" fill="#d6d3d1" />
      <circle cx="76" cy="55" r="2.2" fill="#f97316" />
      <circle cx="44" cy="24" r="4" fill="#d6d3d1" />
      <circle cx="58" cy="68" r="3" fill="#1d4ed8" />
      <circle cx="96" cy="22" r="3.5" fill="#4d7c0f" stroke="#bef264" strokeWidth="0.8" />
      <circle cx="104" cy="50" r="5" fill="#7c2d12" stroke="#fdba74" strokeWidth="0.8" />
      <circle cx="18" cy="60" r="3.5" fill="#4d7c0f" stroke="#bef264" strokeWidth="0.8" />
      <circle cx="22" cy="18" r="3.5" fill="#57534e" stroke="#e7e5e4" strokeWidth="0.8" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
