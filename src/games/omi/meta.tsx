import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'omi',
  category: 'cards',
  title: 'Omi',
  description: 'The Sri Lankan trick-taking game. Team up with your partner, call trumps and win the most of eight tricks.',
  width: 400,
  height: 640,
  controls: { touch: 'Tap a suit to call trumps, tap a card to play it', keyboard: '← → pick a card, Space plays · 1–4 call trumps' },
  input: { track: true, noTap: true },
  variants: difficulty('Relaxed opponents', 'Players who count the high cards', 'Players who remember who is out of a suit'),
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
