import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'tidecraft',
  category: 'sim',
  long: true,
  title: 'Tidecraft',
  description: 'A thirty-day fishing season: cast, reel, sell and upgrade, sail to deeper water and log all 24 species. Saves as you play.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Tap the water to cast, tap when it bites, then hold to keep the zone on the fish',
    keyboard: 'Space casts, hooks and (held) reels; 1–4 Sail, Log, Shop, Sell; arrows and Space in menus',
  },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
