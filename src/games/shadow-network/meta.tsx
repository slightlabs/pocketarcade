import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'shadow-network',
  category: 'strategy',
  long: true,
  title: 'Shadow Network',
  description: 'Build a chain of agents across a city full of informers. Read the numbers, work out who can be trusted, and stay a step ahead of the inspector on your trail.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a person, then Recruit, Check or Decoy; Next day', keyboard: 'Arrows move, Space presses, Q/E jump between buttons, 0 levels' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
