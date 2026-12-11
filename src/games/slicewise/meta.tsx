import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'slicewise',
  category: 'iq',
  also: ['puzzle'],
  long: true,
  title: 'Slicewise',
  description: 'What shape is left when a blade cuts a solid? Tilt, turn and raise the blade until the cut face matches the outline. Thirty levels and an endless mode.',
  width: 360,
  height: 640,
  controls: { touch: 'Set the blade with the buttons, then Cut', keyboard: 'Arrows move, Space presses' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#422006" />
      <path d="M60 10 L92 26 V56 L60 72 L28 56 V26 Z" fill="#f59e0b" />
      <path d="M60 42 L92 26 V56 L60 72 Z" fill="#b45309" />
      <path d="M28 46 L60 22 L92 46 L60 60 Z" fill="#fee2e2" stroke="#dc2626" strokeWidth="3" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
