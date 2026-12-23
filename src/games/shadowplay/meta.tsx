import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'shadowplay',
  category: 'puzzle',
  title: 'Shadowplay',
  description: 'Hold paper cut-outs between a lamp and the wall so their shadows make a figure: a house, a cat, a rocket, a snail. Drag a shadow across the wall, turn its piece, and slide it nearer the lamp for a bigger, softer shadow or nearer the wall for a small, sharp one. A meter shows how closely your shadow matches the picture; peek at a chalk outline if you are stuck. Twenty-four figures. Saves as you go.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Tap a cut-out, drag its shadow on the wall; buttons turn it and move it nearer the lamp or the wall',
    keyboard: '1–5 pick a piece, arrows move it, Space turns it, E nearer the lamp, Q nearer the wall',
  },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
