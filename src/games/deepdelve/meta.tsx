import type { GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'deepdelve',
  category: 'adventure',
  long: true,
  title: 'Deepdelve',
  description: 'Torchlit dungeon crawl: fight down fifteen floors, pick relics and slay three guardians. Your run is saved.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Swipe, use the d-pad or tap beside your hero to move and attack. Tap the potion to heal',
    keyboard: 'Arrows move and attack, Space waits a turn, Q drinks a potion, 1–3 pick a relic',
  },
  input: { swipe: true, dpad: true, track: true, noTap: true },
  stages: 15,
  variants: {
    label: 'Hero',
    default: 'warrior',
    choices: [
      { id: 'warrior', label: 'Warrior', hint: 'Most health and defence' },
      { id: 'rogue', label: 'Rogue', hint: 'Critical hits and extra gold' },
      { id: 'seer', label: 'Seer', hint: 'Sees further, stronger potions' },
    ],
  },
  scoreLabel: 'points',
  load: () => import('./index'),
};

export default meta;
