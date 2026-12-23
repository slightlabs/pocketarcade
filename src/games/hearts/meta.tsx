import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'hearts',
  category: 'cards',
  title: 'Hearts',
  description: 'Dodge the hearts and the Queen of Spades in this four-player trick game against the computer. Lowest score wins.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap cards to pick three to pass, then tap a card to play it', keyboard: 'Arrows pick a card, Space selects or plays, Up passes' },
  input: { track: true, noTap: true },
  variants: difficulty('Relaxed computer players', 'Sensible play', 'Sharper passing and play'),
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
