import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'kings-flight',
  category: 'strategy',
  also: ['board'],
  long: true,
  title: 'King’s Flight',
  description: 'An old Norse siege game with unequal sides. Lead a king breaking out to the corners, then switch and command the army that must trap him, over twelve battles on three boards.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a piece, then where it slides', keyboard: 'Arrows move, Space presses, Q/E jump between buttons, 0 levels' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
