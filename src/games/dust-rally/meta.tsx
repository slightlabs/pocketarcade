import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'dust-rally',
  category: 'sports',
  long: true,
  title: 'Dust Rally',
  description: 'An eight-race rally championship against five rivals. Drift through meadow, desert, snow and autumn tracks, boost with nitro, and spend prize money on your car. Saves between races.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Hold left or right of centre to steer (further out turns harder); hold NITRO to boost',
    keyboard: 'Left and right steer, Down brakes, hold Space for nitro; arrows and Space in the garage',
  },
  input: { track: true, noTap: true },
  variants: difficulty('Slower rivals', 'A proper race', 'Faster rivals'),
  realTime: true,
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
