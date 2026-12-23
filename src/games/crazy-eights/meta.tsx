import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'crazy-eights',
  category: 'cards',
  title: 'Crazy Eights',
  description: 'Match the suit or number to shed your cards first; eights are wild. You against two computer players, first to 100.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a card to play it; tap the deck to draw when you can’t', keyboard: 'Arrows pick a card, Space plays, Down draws' },
  input: { track: true, noTap: true },
  variants: difficulty('Relaxed computer players', 'Sensible play', 'Remembers what you lack'),
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
