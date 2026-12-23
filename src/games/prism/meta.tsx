import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'prism',
  category: 'puzzle',
  daily: true,
  title: 'Prism',
  description: 'Daily light puzzle: flip mirrors, mix beams, light every target.',
  width: 480,
  height: 480,
  controls: { touch: 'Tap a mirror to flip it', keyboard: 'Arrows to move · Space to flip' },
  input: { track: true, precise: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
