import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'lily-shove',
  category: 'puzzle',
  long: true,
  title: 'Lily Shove',
  description: 'Help a frog shove crates onto lily pads across sixty garden levels in six chapters. Every level is solvable; beat the push par for three stars. Undo freely; progress saves.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Swipe to hop and push; tap a tile to walk there; Undo and Restart below',
    keyboard: 'Arrows hop and push, Q or Backspace undoes, E restarts, Space plays',
  },
  input: { swipe: true, track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
