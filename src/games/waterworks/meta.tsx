import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'waterworks',
  category: 'puzzle',
  long: true,
  daily: true,
  title: 'Waterworks',
  description: 'Turn the pipe tiles until water from the pump reaches every tap, with no leaks. Work through thirty Pipe Packs boards, from garden taps to city works with gaps to pipe around, earning stars for solving near par, try the daily board, or play a quick random one.',
  width: 360,
  height: 540,
  controls: { touch: 'Tap a tile to turn it clockwise', keyboard: 'Arrows move, Space turns, 1 hint' },
  input: { track: true, noTap: true },
  variants: difficulty('A 5×5 board', 'A 7×7 board', 'A 9×9 board'),
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
