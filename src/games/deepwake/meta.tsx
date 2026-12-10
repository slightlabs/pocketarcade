import { difficulty, svg, type GameMeta } from '../../registry/kit';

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
  scoreLabel: 'points',
  preview: svg(
    <>
      <defs>
        <linearGradient id="dw" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0e7490" />
          <stop offset="1" stopColor="#020617" />
        </linearGradient>
        <radialGradient id="dl">
          <stop offset="0" stopColor="#fef9c3" stopOpacity="0.5" />
          <stop offset="1" stopColor="#fef9c3" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="120" height="80" fill="url(#dw)" />
      <path d="M0 0H22V30L14 50L18 80H0Z M120 0H96V22L104 44L98 80H120Z" fill="#1e3a8a" />
      <path d="M40 80L52 64H74L84 80Z" fill="#3b0764" />
      <circle cx="66" cy="38" r="26" fill="url(#dl)" />
      <ellipse cx="58" cy="38" rx="11" ry="6.5" fill="#facc15" />
      <rect x="54" y="28" width="7" height="5" rx="1.5" fill="#eab308" />
      <circle cx="63" cy="37" r="2.6" fill="#0ea5e9" />
      <path d="M62 60h8l-4 6z" fill="#fbbf24" />
      <circle cx="66" cy="62" r="7" fill="#fbbf24" opacity="0.35" />
      <ellipse cx="92" cy="54" rx="6" ry="4.5" fill="#f472b6" opacity="0.8" />
      <path d="M88 56q1 6 0 10M92 57q1 6 0 10M96 56q1 6 0 10" stroke="#f472b6" strokeWidth="0.8" fill="none" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
