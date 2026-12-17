import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'kings-flight',
  category: 'strategy',
  also: ['board'],
  long: true,
  title: 'King’s Flight',
  description: 'An old Norse siege game with unequal sides. Lead a king breaking out to the corners, then switch and command the army that must trap him, over twelve battles on three boards.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a piece, then where it slides', keyboard: 'Arrows move, Space presses, Q/E jump between buttons, 0 levels' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#1d120b" />
      <path d="M25 5h70v70H25z" fill="#b89068" />
      <path d="M39 5v70M53 5v70M67 5v70M81 5v70M25 19h70M25 33h70M25 47h70M25 61h70" stroke="#7c5a3a" />
      <path d="M25 5h14v14H25zM81 5h14v14H81zM25 61h14v14H25zM81 61h14v14H81z" fill="#166534" />
      <path d="M54 44l-1-10 4 4 3-6 3 6 4-4-1 10z" fill="#facc15" stroke="#713f12" />
      <g fill="#e7e5e4"><circle cx="46" cy="40" r="5" /><circle cx="74" cy="40" r="5" /><circle cx="60" cy="54" r="5" /></g>
      <g fill="#b91c1c"><circle cx="60" cy="12" r="5" /><circle cx="32" cy="40" r="5" /><circle cx="88" cy="40" r="5" /><circle cx="60" cy="68" r="5" /></g>
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
