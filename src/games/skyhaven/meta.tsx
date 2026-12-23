import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'skyhaven',
  category: 'sim',
  long: true,
  title: 'Skyhaven',
  description: 'Grow a colony on a floating island through seasons and storms, and light the Sky Beacon. Saves as you play.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Pick a building below, then tap the island to place it. Tap the speed button to hurry time',
    keyboard: 'Arrows move, 1–9 or Q/E pick a building, Space places or repairs, 0 clears, Backspace changes speed',
  },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
