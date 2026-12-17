import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'convoy',
  category: 'strategy',
  long: true,
  title: 'Convoy',
  description: 'Merchants sail straight through raider waters, and every raider shows where it will strike. You have three escorts and one turn to push, block and shoot the danger away.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap an escort, a lit square to sail, then a ringed ship to act; End turn', keyboard: 'Arrows move, Space presses, Q/E jump between buttons, 0 levels' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#0e7490" />
      <path d="M0 0h24v20H0zM48 0h24v20H48zM96 0h24v20H96zM24 20h24v20H24zM72 20h24v20H72zM0 40h24v20H0zM48 40h24v20H48zM96 40h24v20H96zM24 60h24v20H24zM72 60h24v20H72z" fill="#136f92" />
      <path d="M60 30q16 12 11 36H49q-5-24 11-36z" fill="#fbbf24" stroke="#0f172a" strokeWidth="2.5" />
      <path d="M53 46h14v6H53z" fill="#b45309" />
      <path d="M53 55h14v6H53z" fill="#0e7490" />
      <path d="M18 22q11 8 8 26H10q-3-18 8-26z" fill="#60a5fa" stroke="#0f172a" strokeWidth="2.5" />
      <path d="M102 58q-11-8-8-26h16q3 18-8 26z" fill="#ef4444" stroke="#0f172a" strokeWidth="2.5" />
      <path d="M90 44H78M83 38l-6 6 6 6" stroke="#ff5252" strokeWidth="4" fill="none" />
      <path d="M60 6l-8 10h16z" fill="#86efac" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
