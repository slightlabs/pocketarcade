import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'gem-quarry',
  category: 'puzzle',
  title: 'Gem Quarry',
  description: 'Slide the board to fuse matching gems. Stones drop in: fuse gems beside them to smash them.',
  width: 480,
  height: 480,
  controls: { touch: 'Swipe or use the arrow pad', keyboard: 'Arrow keys or WASD' },
  input: { swipe: true, dpad: true },
  variants: difficulty('A stone every 12 moves, breaks in one hit', 'A stone every 9 moves, two hits to break', 'A stone every 6 moves, two hits to break'),
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
