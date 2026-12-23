import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'deepwake',
  category: 'arcade',
  long: true,
  title: 'Deepwake',
  description:
    'Pilot a lamp-lit submarine into a vast undersea cave. Gather shells, pearls, gold and gems, dodge glowing jellies and eels, and surface before your air runs out. Upgrade at the dock to dive deeper and recover five lost relics. Saves as you play.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Drag anywhere to steer like a joystick; tap the dock buttons to upgrade and dive',
    keyboard: 'Arrow keys steer; at the dock, arrows pick and Space chooses',
  },
  input: { track: true, noTap: true },
  variants: difficulty('More air, gentler creatures', 'The full expedition', 'Less air, fiercer creatures'),
  realTime: true,
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
