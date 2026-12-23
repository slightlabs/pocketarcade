import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'lockflight',
  category: 'puzzle',
  long: true,
  title: 'Lockflight',
  description: 'Work narrowboats up and down a flight of canal locks while saving water. Run a paddle and one step of water falls through a gate: the reservoir fills the lock below it, a full lock empties into the next, and water poured into a full lock spills over the weir and is lost. A gate opens only when the water is level on both sides, and a lock holds one boat. Every unit drawn from the top reservoir counts, so share water between boats going up and down. Twenty flights, from a single lock to staircases with short pounds between them, each with an exact par. Saves as you go.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Tap a boat, then an arrow to move it; tap 💧 under a gate to let water fall through it',
    keyboard: 'Up and Down pick a boat, Left and Right move it, digits run the paddle at that gate, 0 undo, Q flights',
  },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
