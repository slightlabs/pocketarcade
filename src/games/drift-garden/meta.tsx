import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'drift-garden',
  category: 'puzzle',
  daily: true,
  title: 'Drift Garden',
  description: 'Daily sliding puzzle: every swipe moves every seed. Plant each one in its pot.',
  width: 360,
  height: 500,
  controls: { touch: 'Swipe or use the arrow pad · Undo and Restart below the garden', keyboard: 'Arrow keys or WASD · 0 or Backspace to undo' },
  input: { swipe: true, dpad: true, track: true, noTap: true },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
