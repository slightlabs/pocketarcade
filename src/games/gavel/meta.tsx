import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'gavel',
  category: 'strategy',
  long: true,
  title: 'Gavel',
  description: 'An auction room full of rivals with habits you can learn. Build sets that grow in value, read who is bluffing, seal your bids, and stop one step before a lot costs too much.',
  width: 360,
  height: 640,
  controls: { touch: 'Press Bid to raise or Pass to drop out; set an amount and Seal it', keyboard: 'Arrows move, Space presses, Q/E jump between buttons, 0 levels' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#5b2333" />
      <path d="M0 60h120v20H0z" fill="#7c4a21" />
      <path d="M18 56h40v8H18z" fill="#b45309" stroke="#3b1822" strokeWidth="2" />
      <g transform="rotate(-32 46 32)"><path d="M44 30h46v7H44z" fill="#d97706" stroke="#3b1822" strokeWidth="2" /><path d="M26 18h20v31H26z" fill="#b45309" stroke="#3b1822" strokeWidth="2" /><path d="M26 24h20M26 43h20" stroke="#fde68a" strokeWidth="3" /></g>
      <path d="M88 34h14q-5 8 4 14 3 10-6 14H90q-9-4-6-14 9-6 4-14z" fill="#38bdf8" stroke="#1c1917" strokeWidth="2" />
      <path d="M84 50h22" stroke="#fff" strokeWidth="2.5" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
