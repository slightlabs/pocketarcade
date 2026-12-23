import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'loomwork',
  category: 'puzzle',
  long: true,
  title: 'Loomwork',
  description: 'Weave a pattern by working out its draft. Each warp thread runs through one shaft, and each row of weft lifts some shafts. Where a lifted warp crosses the weft its colour shows; elsewhere the weft shows. Mark the lifts, the threading or both until your cloth matches the pattern. Twenty-five cloths: plain weave, twills, colour-and-weave checks and houndstooth, then whole drafts where any answer that weaves the same cloth counts. Tips cost a star. Saves as you go.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Tap the boxes on the right to lift shafts for each row, or the top grid to thread a warp; drag to mark several',
    keyboard: 'Arrows move, Space marks, E or Q switch between threading and lifts, 1 tip, 0 clear',
  },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
