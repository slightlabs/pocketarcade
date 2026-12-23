import { difficulty, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'runeward',
  category: 'adventure',
  also: ['cards', 'strategy'],
  long: true,
  title: 'Runeward',
  description: 'A deckbuilding climb through three acts. Pick your path, fight with cards against foes who show their next move, collect relics and new cards, and face three bosses. Saves after every play.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Tap a card to play it (tap a foe to aim); End turn when done; tap the map to choose your path',
    keyboard: '1–9 play a card, Left/Right aim, Space confirms, E ends the turn; arrows and Space elsewhere',
  },
  input: { track: true, noTap: true },
  variants: difficulty('Softer foes', 'The intended climb', 'Tougher foes'),
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
