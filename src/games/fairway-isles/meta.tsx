import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'fairway-isles',
  category: 'sports',
  long: true,
  title: 'Fairway Isles',
  description: 'An eighteen-hole minigolf tour over three courses: meadow, sandy cove and crystal caves, with slopes, sand, water, bumpers, windmills and sliding blocks. Saves after every stroke.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Drag back anywhere to aim and set power, then let go',
    keyboard: 'Left/Right aim, Up/Down power, Space putts',
  },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
