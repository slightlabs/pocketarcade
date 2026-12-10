import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'tidecraft',
  category: 'sim',
  long: true,
  title: 'Tidecraft',
  description: 'A thirty-day fishing season: cast, reel, sell and upgrade, sail to deeper water and log all 24 species. Saves as you play.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Tap the water to cast, tap when it bites, then hold to keep the zone on the fish',
    keyboard: 'Space casts, hooks and (held) reels; 1–4 Sail, Log, Shop, Sell; arrows and Space in menus',
  },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect x="0" y="0" width="120" height="34" fill="#5fb4ea" />
      <rect x="0" y="34" width="120" height="46" fill="#1f8fb3" />
      <rect x="0" y="62" width="120" height="18" fill="#0b3a5c" />
      <circle cx="96" cy="12" r="6" fill="#fff8dc" />
      <path d="M14 34H50L44 41H20Z" fill="#b45309" />
      <rect x="32" y="25" width="5" height="9" fill="#facc15" />
      <circle cx="34.5" cy="22" r="2.5" fill="#fcd9b6" />
      <path d="M36 28Q48 14 58 12" stroke="#78350f" strokeWidth="1.5" fill="none" />
      <path d="M58 12Q70 22 74 34V52" stroke="#f1f5f9" strokeWidth="0.8" fill="none" />
      <circle cx="74" cy="34" r="2" fill="#ef4444" />
      <ellipse cx="84" cy="56" rx="9" ry="4" fill="#fb923c" />
      <path d="M75 56L71 52V60Z" fill="#fb923c" />
      <ellipse cx="30" cy="66" rx="7" ry="3" fill="#93c5fd" />
      <ellipse cx="100" cy="70" rx="6" ry="2.5" fill="#34d399" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
