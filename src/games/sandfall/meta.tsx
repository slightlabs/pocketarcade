import type { GameMeta } from '../../registry/kit';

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
  load: () => import('./index'),
};

export default meta;
