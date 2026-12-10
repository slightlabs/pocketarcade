import { difficulty, svg, type GameMeta } from '../../registry/kit';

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
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#0b2540" />
      <path d="M60 74L20 10H70Z" fill="#fef08a" opacity="0.35" />
      <circle cx="34" cy="30" r="5" fill="#334155" stroke="#fff" strokeOpacity="0.5" />
      <path d="M44 22l8 3-8 3z" fill="#f8fafc" />
      <path d="M40 25h6" stroke="#7c2d12" strokeWidth="3" />
      <rect y="70" width="120" height="10" fill="#0f172a" />
      <path d="M57 74l1-14h4l1 14z" fill="#f8fafc" />
      <rect x="57" y="64" width="6" height="3" fill="#dc2626" />
      <circle cx="60" cy="58" r="4" fill="#fef9c3" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
