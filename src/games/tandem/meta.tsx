import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'tandem',
  category: 'versus',
  also: ['puzzle', 'kids'],
  long: true,
  title: 'Tandem',
  description: 'Two birds, one stretchy rope and a parcel to deliver. Tilt it, swing it and throw it through thirty levels, with a friend or with your own two thumbs. Then pull against each other in five contests for two players, or take on the computer.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Left side moves the red bird, right side the blue bird',
    keyboard: 'WASD moves the red bird, arrows the blue bird, E restarts, 0 map',
  },
  input: { track: true, multitouch: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#7dd3fc" />
      <circle cx="98" cy="14" r="8" fill="#fde68a" />
      <path d="M30 26Q44 58 60 56Q78 56 90 24" stroke="#7c2d12" strokeWidth="2.5" fill="none" />
      <rect x="51" y="38" width="18" height="17" rx="3" fill="#d97706" stroke="#78350f" strokeWidth="1.5" />
      <path d="M60 38V55M51 46H69" stroke="#fef3c7" strokeWidth="2" />
      <circle cx="28" cy="22" r="10" fill="#f87171" />
      <path d="M20 22L8 12L24 15Z" fill="#dc2626" />
      <path d="M37 21L44 24L37 26Z" fill="#fbbf24" />
      <circle cx="32" cy="19" r="2" fill="#0f172a" />
      <circle cx="92" cy="22" r="10" fill="#3b82f6" />
      <path d="M100 22L112 12L96 15Z" fill="#1d4ed8" />
      <path d="M83 21L76 24L83 26Z" fill="#fbbf24" />
      <circle cx="88" cy="19" r="2" fill="#0f172a" />
      <rect y="72" width="120" height="8" fill="#4ade80" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
