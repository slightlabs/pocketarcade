import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'starsling',
  category: 'puzzle',
  long: true,
  title: 'Starsling',
  description: 'Forty gravity-slingshot puzzles across four sectors of space. Pull back to fling your probe, let planets bend its path, and reach the beacon; gather every crystal on the way for three stars. Orbiting moons, black holes, asteroid fields and wormholes join as you go.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Drag back anywhere and let go to launch; tap during flight to boost',
    keyboard: 'Left/Right aim, Up/Down power, Space launches (and boosts in flight), E for levels',
  },
  input: { track: true, noTap: true },
  variants: difficulty('Longer preview, bigger beacon, two boosts', 'A fair flight', 'Short preview, small beacon'),
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
