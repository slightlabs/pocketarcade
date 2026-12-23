import { difficulty, type GameMeta } from '../../registry/kit';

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
  load: () => import('./index'),
};

export default meta;
