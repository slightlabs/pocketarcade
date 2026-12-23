import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'spanwright',
  category: 'puzzle',
  long: true,
  title: 'Spanwright',
  description: 'Build bridges from road, wood and steel, then send a car, truck or bus across. Beams flex and snap under real physics. Twenty gaps over three regions, with stars for coming in under budget. Saves as you play.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Drag from a joint to lay a beam (or tap two points); pick materials below; Test to send the vehicle',
    keyboard: 'Arrow keys move the cursor, Space picks and builds, Q switches material, E tests',
  },
  input: { track: true, noTap: true },
  variants: difficulty('Stronger beams', 'Standard beams', 'Weaker beams'),
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
