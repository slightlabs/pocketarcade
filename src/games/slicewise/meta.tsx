import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'slicewise',
  category: 'iq',
  also: ['puzzle'],
  long: true,
  title: 'Slicewise',
  description: 'What shape is left when a blade cuts a solid? Tilt, turn and raise the blade until the cut face matches the outline. Thirty levels and an endless mode.',
  width: 360,
  height: 640,
  controls: { touch: 'Set the blade with the buttons, then Cut', keyboard: 'Arrows move, Space presses' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
