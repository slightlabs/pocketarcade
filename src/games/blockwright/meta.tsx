import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'blockwright',
  category: 'iq',
  also: ['puzzle'],
  long: true,
  title: 'Blockwright',
  description: 'Stack blocks so your model throws the shadows on the walls, with as few blocks as you can. Thirty levels and an endless mode.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a square on the plan to raise its tower', keyboard: 'Arrows move, Space presses' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#1e1533" />
      <path d="M60 4 L104 26 V48 L60 70 L16 48 V26 Z" fill="#8b7bb8" />
      <path d="M60 30 L82 41 L60 52 L38 41 Z" fill="#fcd34d" />
      <path d="M38 41 L60 52 V74 L38 63 Z" fill="#f59e0b" />
      <path d="M82 41 L60 52 V74 L82 63 Z" fill="#b45309" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
