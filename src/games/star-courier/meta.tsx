import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'star-courier',
  category: 'strategy',
  title: 'Star Courier',
  description: 'Trade across seven star systems, run contracts, fight pirates and pay off your ship by day 150. Saves at every dock.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Tap buttons to trade and travel. In a fight, drag to fly; your guns fire on their own',
    keyboard: 'Arrows pick a button and Space presses it, 1–4 switch tabs. In a fight, ← → turn, ↑ thrusts, Space jumps away',
  },
  input: { track: true, noTap: true },
  scoreLabel: 'credits',
  preview: svg(
    <>
      <rect x="0" y="0" width="120" height="80" fill="#060a1c" />
      <circle cx="92" cy="22" r="18" fill="#7c3aed" />
      <circle cx="86" cy="16" r="8" fill="#a78bfa" opacity="0.5" />
      <ellipse cx="92" cy="22" rx="30" ry="6" fill="none" stroke="#c4b5fd" strokeWidth="1.5" opacity="0.6" />
      <rect x="12" y="10" width="1.5" height="1.5" fill="#fff" />
      <rect x="40" y="30" width="1.5" height="1.5" fill="#fff" />
      <rect x="64" y="60" width="1.5" height="1.5" fill="#fff" />
      <rect x="20" y="66" width="1.5" height="1.5" fill="#fff" />
      <path d="M58 48L38 40L42 48L38 56Z" fill="#e2e8f0" />
      <path d="M38 44L26 48L38 52Z" fill="#67e8f9" opacity="0.8" />
      <path d="M62 48L100 40" stroke="#67e8f9" strokeWidth="2" />
      <path d="M104 40L96 36L98 40L96 44Z" fill="#f87171" />
      <circle cx="104" cy="40" r="6" fill="#fde68a" opacity="0.5" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
