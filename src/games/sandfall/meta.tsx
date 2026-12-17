import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'sandfall',
  category: 'puzzle',
  also: ['kids'],
  long: true,
  title: 'Sandfall',
  description: 'Dig through the dirt and let sand, water and lava pour where you want them. Fill the jars, grow the plants, burn down wooden doors and draw planks to steer the flow. Forty puzzles in five worlds, plus a sandbox where anything goes.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Drag to dig or draw; buttons below change tools',
    keyboard: 'Arrows move the cursor, hold Space to dig, Q changes tool, E restarts',
  },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#78502d" />
      <path d="M30 14H54V26L76 54V60H64V56L40 28H30Z" fill="#141828" />
      <rect x="32" y="14" width="20" height="8" fill="#f0cd6e" />
      <path d="M44 22H50L72 52V66H67V54Z" fill="#f0cd6e" />
      <path d="M60 58V74H80V58" stroke="#bef0ff" strokeWidth="3" fill="none" />
      <rect x="62" y="64" width="16" height="9" fill="#f0cd6e" />
      <rect x="90" y="12" width="22" height="12" fill="#3282f0" />
      <rect x="8" y="50" width="24" height="10" fill="#ff5a14" />
      <path d="M100 74V50M100 60l7-5M100 54l-7-5" stroke="#4ade80" strokeWidth="3" />
      <circle cx="100" cy="46" r="5" fill="#f9a8d4" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
