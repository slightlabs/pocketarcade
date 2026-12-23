import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'mines',
  category: 'puzzle',
  long: true,
  daily: true,
  title: 'Mines',
  description: 'Clear the field without hitting a mine. Numbers tell you how many are next door. Take the Minefield Tour through fifteen shaped fields (diamonds, crosses, rings and hearts) with three hearts each, earning a star for every heart you keep, sweep the daily field, or play classic, where one mine ends it.',
  width: 360,
  height: 620,
  controls: { touch: 'Tap to dig, hold to flag (or switch to Flag mode)', keyboard: 'Arrows move, Space digs, 0 or Backspace flags' },
  input: { track: true, noTap: true },
  variants: difficulty('9×11, 12 mines', '10×14, 24 mines', '12×17, 42 mines'),
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
