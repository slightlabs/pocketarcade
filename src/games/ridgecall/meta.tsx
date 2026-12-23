import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'ridgecall',
  category: 'puzzle',
  long: true,
  title: 'Ridgecall',
  description: 'Carry a radio signal from the station to every village over real hills. Masts link only when they are in range and the line between their tips clears the ground, so a ridge, or a forest on it, cuts the signal. Water never blocks. Hold a finger on the map to see what a mast there would reach, then let go to build. Villages receive but never pass the signal on. Thirty maps across meadows, coast, highlands, old forest and high peaks; three stars for matching par. Saves as you go.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Hold on the map to see what a mast would reach, let go to build; tap a mast to take it down',
    keyboard: 'Arrows move, Space builds or removes a mast, 0 or Backspace undoes, 1 tip, 2 clear, Q maps',
  },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
