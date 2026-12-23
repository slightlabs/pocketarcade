import type { GameMeta } from '../../registry/kit';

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
  load: () => import('./index'),
};

export default meta;
