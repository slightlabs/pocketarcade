import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'fever-map',
  category: 'strategy',
  long: true,
  title: 'Fever Map',
  description: 'An outbreak is loose on a map of towns. Place clinics, close the right roads, run vaccine drives and fund the labs, with never quite enough money to do it all at once.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a town, then Clinic or Vaccinate; tap a road’s dot to close it; Next day', keyboard: 'Arrows move, Space presses, Q/E jump between buttons, 0 levels' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
