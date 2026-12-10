import { svg, type GameMeta } from '../../registry/kit';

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
  preview: svg(
    <>
      <rect width="120" height="80" fill="#bae6fd" />
      <path d="M0 30h30v14h30v14h30v14h30v8H0z" fill="#65a30d" />
      <rect x="30" y="34" width="30" height="16" fill="#0284c7" />
      <rect x="60" y="54" width="30" height="10" fill="#0284c7" />
      <rect x="0" y="24" width="30" height="10" fill="#0284c7" />
      <path d="M30 18v32M60 34v30M90 50v26" stroke="#3f2a14" strokeWidth="3" />
      <path d="M36 30h20l3 3-3 3H36z" fill="#1f2937" />
      <rect x="38" y="25" width="15" height="5" fill="#b91c1c" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
