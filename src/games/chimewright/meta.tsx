import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'chimewright',
  category: 'puzzle',
  also: ['kids'],
  long: true,
  shares: true,
  title: 'Chimewright',
  description: 'Build a marble run that plays a tune. Place chimes, ramps, splitters and flippers so every falling marble rings the right note at the right time. Thirty original tunes to rebuild, then a studio where you make your own and share it as a link.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Pick a piece, tap a square to place it, tap again to remove it',
    keyboard: 'Arrows and Space place, 1–6 pick a piece, E plays, Q listens, 0 map',
  },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
