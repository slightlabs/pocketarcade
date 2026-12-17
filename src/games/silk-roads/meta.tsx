import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'silk-roads',
  category: 'strategy',
  long: true,
  title: 'Silk Roads',
  description: 'Join far-off market towns with roads of your own before rival houses cut you off. Choose when to save, when to grab the mountain pass, and which contracts you can still finish.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a road’s number, then Claim; or Trade for coins; tap a contract to see its route', keyboard: 'Arrows move, Space presses, Q/E jump between buttons, 0 levels' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#e3c58f" />
      <path d="M20 60L44 34 74 46 102 20" stroke="#fff" strokeWidth="9" fill="none" />
      <path d="M20 60L44 34 74 46 102 20" stroke="#1d4ed8" strokeWidth="6" fill="none" />
      <path d="M22 18L44 34M74 46l24 18" stroke="#dc2626" strokeWidth="6" />
      <path d="M22 18L72 12l30 8M20 60l44 10 34-6" stroke="#8a5a2b" strokeWidth="2.5" strokeDasharray="5 4" fill="none" />
      <g fill="#7c2d12" stroke="#3b210c" strokeWidth="2"><circle cx="22" cy="18" r="6" /><circle cx="44" cy="34" r="6" /><circle cx="74" cy="46" r="6" /><circle cx="98" cy="64" r="6" /><circle cx="72" cy="12" r="5" /></g>
      <g fill="#fde047" stroke="#3b210c" strokeWidth="2"><circle cx="20" cy="60" r="8" /><circle cx="102" cy="20" r="8" /></g>
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
