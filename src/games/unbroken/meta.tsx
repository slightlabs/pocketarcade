import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'unbroken',
  category: 'iq',
  also: ['puzzle'],
  long: true,
  title: 'Unbroken',
  description: 'Draw the whole figure in one stroke, without lifting your finger or going over a line again. Then come one-way lines, and lines you must draw twice. Thirty levels and an endless mode.',
  width: 360,
  height: 640,
  controls: { touch: 'Drag or tap from dot to dot', keyboard: 'Arrows move, Space draws' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
