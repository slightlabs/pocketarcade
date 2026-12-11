import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'vaultbreaker',
  category: 'iq',
  also: ['puzzle'],
  long: true,
  title: 'Vaultbreaker',
  description: 'Crack the vault\'s secret code. Each guess tells you how many symbols are in the right place and how many are in the wrong one, and a dial counts the codes that still fit. Thirty levels and an endless mode.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap symbols to fill the code, then Try', keyboard: '1–7 symbols, arrows and Space' },
  input: { track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#1c1a24" />
      <circle cx="60" cy="40" r="30" fill="#52525b" stroke="#a1a1aa" strokeWidth="4" />
      <circle cx="60" cy="40" r="10" fill="#eab308" />
      <path d="M60 14 V26 M60 54 V66 M34 40 H46 M74 40 H86" stroke="#e4e4e7" strokeWidth="4" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
