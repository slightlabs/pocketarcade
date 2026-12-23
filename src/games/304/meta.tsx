import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: '304',
  category: 'cards',
  title: '304',
  description: 'The Sri Lankan bidding game. Bid for points, hide a trump card, and catch the jacks and nines with your partner.',
  width: 400,
  height: 640,
  controls: { touch: 'Tap − + to set a bid, then Bid or Pass. Tap a card to play it', keyboard: '← → set a bid or pick a card, Space bids or plays, ↓ passes' },
  input: { track: true, noTap: true },
  variants: difficulty('Cautious bidders who often play at random', 'Steady bidders who count the high cards', 'Bolder bidders who also read who is out of a suit'),
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
