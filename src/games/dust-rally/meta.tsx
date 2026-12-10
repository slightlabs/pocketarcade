import { difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'dust-rally',
  category: 'sports',
  long: true,
  title: 'Dust Rally',
  description: 'An eight-race rally championship against five rivals. Drift through meadow, desert, snow and autumn tracks, boost with nitro, and spend prize money on your car. Saves between races.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Hold left or right of centre to steer (further out turns harder); hold NITRO to boost',
    keyboard: 'Left and right steer, Down brakes, hold Space for nitro; arrows and Space in the garage',
  },
  input: { track: true, noTap: true },
  variants: difficulty('Slower rivals', 'A proper race', 'Faster rivals'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect x="0" y="0" width="120" height="80" fill="#5f8f3e" />
      <path d="M-10 70C20 70 30 20 60 20S100 60 130 40" stroke="#7a6446" strokeWidth="26" fill="none" />
      <path d="M-10 70C20 70 30 20 60 20S100 60 130 40" stroke="#a68a64" strokeWidth="21" fill="none" />
      <circle cx="98" cy="18" r="7" fill="#2f6b2a" />
      <circle cx="16" cy="30" r="8" fill="#2f6b2a" />
      <circle cx="34" cy="52" r="6" fill="#c8b08a" opacity="0.6" />
      <circle cx="28" cy="56" r="5" fill="#c8b08a" opacity="0.4" />
      <g transform="translate(44 40) rotate(-60)">
        <rect x="-8" y="-5" width="16" height="10" rx="3" fill="#f97316" />
        <rect x="1" y="-4" width="4" height="8" fill="#0f172a" />
      </g>
      <g transform="translate(78 30) rotate(30)">
        <rect x="-8" y="-5" width="16" height="10" rx="3" fill="#3b82f6" />
        <rect x="1" y="-4" width="4" height="8" fill="#0f172a" />
      </g>
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
