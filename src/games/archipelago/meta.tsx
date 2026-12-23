import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'archipelago',
  category: 'strategy',
  long: true,
  title: 'Archipelago',
  description: 'A whole sea empire in ten minutes. Explore the fog, settle islands, build ports and yards, study sails and guns, and hold enough of the map before rival captains do.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap your island, then another to sail; tap your island to build; End turn', keyboard: 'Arrows move, Space presses, Q/E jump between buttons, 0 levels' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
