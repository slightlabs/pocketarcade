import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'lightkeeper',
  category: 'arcade',
  long: true,
  title: 'Lightkeeper',
  description: 'Keep the lighthouse through foggy nights and bring the ships home. Drag to turn the beam: a ship in the light can see the rocks and steers for harbour, and its captain remembers the way for a few seconds after. Ships left in the dark drift and slow, and the rocks stay hidden until your beam sweeps over them. Tap the lighthouse to switch between a wide beam and a long focused one. Fifteen nights of thickening fog, wind and lightning storms, three stars each. Saves as you go.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Drag to turn the beam; tap the lighthouse to focus it',
    keyboard: 'Left/right turn the beam, Space or up/down switches wide and focused',
  },
  input: { track: true, noTap: true },
  variants: difficulty('Calmer seas', 'A keeper’s night', 'Rough water'),
  realTime: true,
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
