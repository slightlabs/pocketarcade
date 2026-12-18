import { difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'driftwood-isle',
  category: 'adventure',
  long: true,
  title: 'Driftwood Isle',
  description: 'Shipwrecked! Gather wood, flint, fibre and stone, craft an axe, pickaxe and spear, keep a campfire burning through the cold nights, cook crabs, and build a raft to escape. Three isles, each harsher than the last. Saves as you play.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Tap anything to walk there and gather it; Craft and Eat along the bottom',
    keyboard: 'Arrow keys walk, Space gathers what is next to you, Q crafts, E eats',
  },
  input: { track: true, noTap: true },
  stages: 3,
  variants: difficulty('Milder nights, smaller raft', 'The full voyage', 'Hungrier, colder, bigger raft'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#0ea5e9" />
      <ellipse cx="60" cy="44" rx="48" ry="30" fill="#fde68a" />
      <ellipse cx="60" cy="42" rx="36" ry="21" fill="#4ade80" />
      <circle cx="44" cy="34" r="8" fill="#166534" />
      <circle cx="42" cy="31" r="5" fill="#15803d" />
      <rect x="43" y="38" width="3" height="7" fill="#78350f" />
      <circle cx="74" cy="34" r="6" fill="#78716c" />
      <path d="M86 62q4-10 2-18" stroke="#a16207" strokeWidth="2.5" fill="none" />
      <path d="M88 44q6-4 10 2M88 44q-6-4-10 1M88 44q2-6 7-7" stroke="#15803d" strokeWidth="2" fill="none" />
      <circle cx="58" cy="52" r="5" fill="#f97316" />
      <path d="M55 54q3-8 6 0z" fill="#fde047" />
      <rect x="50" y="64" width="18" height="8" fill="#a16207" />
      <path d="M60 64v-12l7 9z" fill="#f5f5f4" />
      <circle cx="68" cy="46" r="3" fill="#fcd9b6" />
      <rect x="65.5" y="49" width="5" height="6" rx="1" fill="#ef4444" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
