import { difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'ironvale',
  category: 'sim',
  long: true,
  title: 'Ironvale',
  description: 'Build a freight railway across three regions. Lay track over hills and rivers, place stations by farms, forests and mines, and run trains to the mills, then carry flour, planks and steel to the towns before the deadline. Saves as you play.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Pick a tool, then drag to lay track or tap to build stations; tap two stations to run a train',
    keyboard: 'Arrows move the cursor, Space builds (Space again ends a track run), 1–4 or Q/E pick tools, 5 changes speed',
  },
  input: { track: true, noTap: true },
  stages: 3,
  variants: difficulty('More money, smaller goals', 'The full campaign', 'Tight budgets, bigger goals'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#7fbf63" />
      <path d="M78 0h12v80H78z" fill="#3b82f6" />
      <path d="M8 46H112" stroke="#475569" strokeWidth="1.5" />
      <path d="M8 52H112" stroke="#475569" strokeWidth="1.5" />
      <path d="M76 44h16v10H76z" fill="#92400e" />
      <rect x="12" y="24" width="12" height="10" fill="#b91c1c" />
      <path d="M10 25l8-6 8 6z" fill="#7f1d1d" />
      <rect x="10" y="34" width="18" height="6" fill="#facc15" />
      <path d="M100 24l-3 16h6z" fill="#e7e5e4" />
      <path d="M100 26l-8-6M100 26l8 6M100 26l6-8M100 26l-6 8" stroke="#78350f" strokeWidth="2" />
      <rect x="40" y="43" width="12" height="12" rx="3" fill="#dc2626" />
      <rect x="54" y="43" width="11" height="12" rx="3" fill="#334155" />
      <rect x="56.5" y="45.5" width="6" height="7" fill="#facc15" />
      <circle cx="44" cy="36" r="3" fill="#e2e8f0" opacity="0.8" />
      <circle cx="40" cy="30" r="4" fill="#e2e8f0" opacity="0.5" />
      <path d="M16 62l5 8H11z M30 60l5 8H25z" fill="#15803d" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
