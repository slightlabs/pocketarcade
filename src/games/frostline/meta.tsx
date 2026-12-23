import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'frostline',
  category: 'strategy',
  long: true,
  title: 'Frostline',
  description: 'A winter campaign where supply wins battles. Move infantry, tanks and guns to take the towns, keep every unit joined to its depot, and drive round the enemy to cut off theirs.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a unit, a marked hex, then an enemy twice; End turn', keyboard: 'Arrows move, Space presses, Q/E jump between buttons, 0 levels' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
