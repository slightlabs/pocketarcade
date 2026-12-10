import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'lily-shove',
  category: 'puzzle',
  long: true,
  title: 'Lily Shove',
  description: 'Help a frog shove crates onto lily pads across sixty garden levels in six chapters. Every level is solvable; beat the push par for three stars. Undo freely; progress saves.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Swipe to hop and push; tap a tile to walk there; Undo and Restart below',
    keyboard: 'Arrows hop and push, Q or Backspace undoes, E restarts, Space plays',
  },
  input: { swipe: true, track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect x="0" y="0" width="120" height="80" fill="#14532d" />
      <rect x="20" y="10" width="80" height="60" fill="#6fb019" />
      <rect x="20" y="10" width="16" height="16" rx="5" fill="#365314" />
      <rect x="84" y="54" width="16" height="16" rx="5" fill="#365314" />
      <circle cx="76" cy="26" r="7" fill="#0e7490" />
      <path d="M76 26L82 24A6 6 0 1 1 82 28Z" fill="#22c55e" />
      <rect x="52" y="34" width="14" height="14" rx="2" fill="#c2853f" stroke="#7c4a1e" strokeWidth="1.5" />
      <ellipse cx="42" cy="52" rx="7" ry="8" fill="#22c55e" />
      <circle cx="39" cy="46" r="2.4" fill="#f0fdf4" />
      <circle cx="45" cy="46" r="2.4" fill="#f0fdf4" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
