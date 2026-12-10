import { difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'echowing',
  category: 'arcade',
  long: true,
  title: 'Echowing',
  description: 'Fly a bat up out of pitch-black caves by sonar. You can only see the rock when your echo sweeps over it, so ping to light the walls for a moment, then fly from memory. Brushing a wall gently is fine; crashing costs a heart. Moths glow in the dark and every few you eat mends a heart, but pings wake sleeping owls, and water drips from the ceiling. Twenty-four caverns in four cave systems, three stars each. Saves as you go.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Hold and drag anywhere to fly like a joystick; tap to ping',
    keyboard: 'Arrows fly, Space pings',
  },
  input: { track: true, noTap: true },
  variants: difficulty('Wider caves, slower owls', 'The real dark', 'Tight caves, fast owls'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#04030a" />
      <circle cx="60" cy="52" r="34" fill="none" stroke="#7dd3fc" strokeOpacity="0.35" />
      <path d="M0 0H30L24 30L34 60L22 80H0Z" fill="#1e3a5f" stroke="#7dd3fc" strokeWidth="1.5" />
      <path d="M120 0H92L98 26L86 54L96 80H120Z" fill="#1e3a5f" stroke="#7dd3fc" strokeWidth="1.5" />
      <path d="M60 52Q50 44 40 47L44 52L48 50L52 55ZM60 52Q70 44 80 47L76 52L72 50L68 55Z" fill="#a78bfa" />
      <ellipse cx="60" cy="52" rx="4" ry="6" fill="#7c3aed" />
      <circle cx="74" cy="22" r="5" fill="#fef08a" opacity="0.5" />
      <circle cx="74" cy="22" r="2" fill="#fef9c3" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
