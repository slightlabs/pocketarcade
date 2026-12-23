import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'tandem',
  category: 'versus',
  also: ['puzzle', 'kids'],
  long: true,
  title: 'Tandem',
  description: 'Two birds, one stretchy rope and a parcel to deliver. Tilt it, swing it and throw it through thirty levels, with a friend or with your own two thumbs. Then pull against each other in five contests for two players, or take on the computer.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Left side moves the red bird, right side the blue bird',
    keyboard: 'WASD moves the red bird, arrows the blue bird, E restarts, 0 map',
  },
  input: { track: true, multitouch: true, noTap: true },
  realTime: true,
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
