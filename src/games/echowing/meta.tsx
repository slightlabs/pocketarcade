import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'echowing',
  category: 'arcade',
  long: true,
  title: 'Echowing',
  description: 'Fly a bat up out of pitch-black caves by sonar. You can only see the rock when your echo sweeps over it, so ping to light the walls for a moment, then fly from memory. Brushing a wall gently is fine; crashing costs a heart. Moths glow in the dark and every few you eat mends a heart, but pings wake sleeping owls, and water drips from the ceiling. Twenty-four caverns in four cave systems, three stars each. Saves as you go.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Hold and drag anywhere to fly like a joystick; tap to ping',
    keyboard: 'Arrows fly, Space pings',
  },
  input: { track: true, noTap: true },
  variants: difficulty('Wider caves, slower owls', 'The real dark', 'Tight caves, fast owls'),
  realTime: true,
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
