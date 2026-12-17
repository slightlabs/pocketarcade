import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'reefkeeper',
  category: 'sim',
  also: ['strategy'],
  long: true,
  title: 'Reefkeeper',
  description: 'Bring a coral reef back to life. Plant corals, add grazers to eat the weed and hunters to keep the grazers in check, then watch the food chain balance itself, or fall over. Keep twelve reefs healthy through storms, heatwaves and starfish plagues, and log thirty species.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Tap a species to see what it eats, then Add; Play runs the days',
    keyboard: 'Arrows and Space press buttons, 1–4 switch lists, E plays or pauses, Q speed, 0 map',
  },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#0369a1" />
      <path d="M0 66Q30 58 60 66T120 64V80H0Z" fill="#fde68a" />
      <path d="M22 68V48M22 58L14 50M22 56L30 46M14 50V44M30 46V40" stroke="#fb923c" strokeWidth="4" strokeLinecap="round" fill="none" />
      <circle cx="92" cy="62" r="11" fill="#a3e635" />
      <path d="M84 62Q88 56 92 62T100 62M86 67Q92 62 98 67" stroke="#4d7c0f" strokeWidth="1.6" fill="none" />
      <path d="M52 68Q46 56 54 48Q48 40 54 32" stroke="#22c55e" strokeWidth="4" fill="none" strokeLinecap="round" />
      <ellipse cx="74" cy="42" rx="10" ry="6" fill="#f97316" />
      <path d="M65 42L57 36V48Z" fill="#f97316" />
      <path d="M72 36.5V47.5M79 38V46" stroke="#fff" strokeWidth="2.4" />
      <path d="M22 20Q50 6 84 17L96 10L92 20L97 28L83 23Q50 30 22 20Z" fill="#94a3b8" />
      <path d="M52 12L60 2L64 12Z" fill="#94a3b8" />
      <circle cx="32" cy="18" r="1.8" fill="#0f172a" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
