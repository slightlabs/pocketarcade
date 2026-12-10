import { difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'stormhold',
  category: 'strategy',
  long: true,
  title: 'Stormhold',
  description: 'A real-time lane battle campaign. Two castles face each other across three lanes. Gold flows in; send footmen, archers, spearmen, knights, mages, clerics and rams down the lanes where they are needed. Spears beat knights, knights ride down archers, mages scatter crowds, and rams ignore everyone to smash the walls. Call arrow volleys, win stars over twenty-four battles in four regions, and upgrade your army between fights. Saves as you go.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Tap a unit card, then tap a lane to send it; the target card rains arrows where you tap',
    keyboard: 'Left/right pick a card, up/down pick a lane, Space sends it',
  },
  input: { track: true, noTap: true },
  variants: difficulty('A slower enemy treasury', 'A fair war', 'A richer, tougher enemy'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#4d7c0f" />
      <rect x="18" y="8" width="16" height="64" fill="#a16207" opacity="0.75" />
      <rect x="52" y="8" width="16" height="64" fill="#a16207" opacity="0.75" />
      <rect x="86" y="8" width="16" height="64" fill="#a16207" opacity="0.75" />
      <rect x="4" y="0" width="112" height="10" fill="#78716c" />
      <rect x="4" y="70" width="112" height="10" fill="#a8a29e" />
      <circle cx="26" cy="48" r="3" fill="#2563eb" />
      <circle cx="58" cy="40" r="3" fill="#2563eb" />
      <circle cx="62" cy="34" r="3" fill="#dc2626" />
      <circle cx="94" cy="22" r="3" fill="#dc2626" />
      <circle cx="90" cy="56" r="3" fill="#2563eb" />
      <path d="M4 0v-4h6v4M110 0v-4h6v4" fill="#78716c" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
