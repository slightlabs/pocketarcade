import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'market-day',
  category: 'sim',
  also: ['strategy'],
  daily: true,
  title: 'Market Day',
  description: 'Fifteen days to trade grain, cloth, glass and spice. Read the news, buy low, sell high.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Tap Buy and Sell on each good, then Next day',
    keyboard: '↑ ↓ pick a good, → buys, ← sells, 5 buys max, 0 sells all, Space for the next day',
  },
  input: { track: true, noTap: true },
  variants: difficulty('More gold, news 3 days ahead', 'News 2 days ahead', 'Less gold, news a day ahead, wilder prices'),
  challenge: true,
  scoreLabel: 'gold',
  load: () => import('./index'),
};

export default meta;
