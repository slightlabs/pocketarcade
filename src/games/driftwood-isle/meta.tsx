import { difficulty, type GameMeta } from '../../registry/kit';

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
  realTime: true,
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
