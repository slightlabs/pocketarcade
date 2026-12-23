import type { GameMeta } from '../../registry/kit';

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
  load: () => import('./index'),
};

export default meta;
