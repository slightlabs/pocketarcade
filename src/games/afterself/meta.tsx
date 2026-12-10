import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'afterself',
  category: 'puzzle',
  long: true,
  title: 'Afterself',
  description: 'A time-loop puzzle where you team up with yourself. Each loop gives you a handful of turns; when they run out, time rewinds and your past self replays every move beside you. Plates hold doors open only while someone stands on them, so one self waits on a plate while the next walks through, crates wedge plates down for good, and in the hardest rooms you slip through doors in the one turn a passing self holds them open. Twelve hand-made rooms with undo. Saves as you go.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Swipe to move; Wait, Undo and Rewind buttons below the room',
    keyboard: 'Arrows move, Space waits, Q or Backspace undoes, E rewinds',
  },
  input: { swipe: true, track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#0c0a1d" />
      <rect x="10" y="10" width="100" height="60" fill="#201f42" />
      <rect x="54" y="10" width="12" height="24" fill="#433187" />
      <rect x="54" y="46" width="12" height="24" fill="#433187" />
      <rect x="55" y="34" width="10" height="12" fill="#f59e0b" opacity="0.35" />
      <rect x="22" y="52" width="12" height="12" rx="3" fill="#f59e0b" />
      <circle cx="28" cy="52" r="5" fill="#60a5fa" opacity="0.6" />
      <circle cx="48" cy="40" r="5" fill="#fbbf24" />
      <circle cx="94" cy="40" r="7" fill="none" stroke="#fde047" strokeWidth="2" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
