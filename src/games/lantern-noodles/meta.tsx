import { difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'lantern-noodles',
  category: 'sim',
  long: true,
  title: 'Lantern Noodles',
  description: 'Run a night-market noodle stall for 24 nights. Boil noodles, ladle miso, clear or spicy broth, add toppings, steam dumplings and pour tea, then serve each customer before their patience runs out. Upgrade the stall between nights. Saves as you play.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Tap pots, broths and toppings to cook; tap a bowl, then a customer, to serve',
    keyboard: 'Arrow keys move between stations, Space taps',
  },
  input: { track: true, noTap: true },
  variants: difficulty('Patient customers, smaller goals', 'The full season', 'Hurried customers, bigger goals'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#312e81" />
      <rect y="40" width="120" height="40" fill="#3f2a1e" />
      <rect y="38" width="120" height="6" fill="#b45309" />
      <path d="M0 8Q60 22 120 8" stroke="#78350f" fill="none" />
      <ellipse cx="20" cy="16" rx="4" ry="5" fill="#ef4444" />
      <ellipse cx="60" cy="19" rx="4" ry="5" fill="#f97316" />
      <ellipse cx="100" cy="16" rx="4" ry="5" fill="#ef4444" />
      <circle cx="35" cy="30" r="9" fill="#fb923c" />
      <path d="M28 24l-3-6 6 3zM42 24l3-6-6 3z" fill="#ea580c" />
      <circle cx="85" cy="30" r="9" fill="#f8fafc" />
      <circle cx="81" cy="29" r="2.5" fill="#1f2937" />
      <circle cx="89" cy="29" r="2.5" fill="#1f2937" />
      <path d="M44 56q16 12 32 0z" fill="#e0f2fe" />
      <ellipse cx="60" cy="56" rx="16" ry="4.5" fill="#d6a35c" />
      <path d="M50 55q5-2 10 0t10 0" stroke="#fde68a" fill="none" />
      <ellipse cx="56" cy="54" rx="3" ry="2" fill="#fff" />
      <circle cx="56" cy="54" r="1.1" fill="#f59e0b" />
      <circle cx="64" cy="55" r="1" fill="#22c55e" />
      <circle cx="66" cy="53.5" r="1" fill="#22c55e" />
      <circle cx="52" cy="46" r="3" fill="#f1f5f9" opacity="0.4" />
      <circle cx="58" cy="42" r="4" fill="#f1f5f9" opacity="0.3" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
