import { svg, type GameMeta } from '../../registry/kit';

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
  preview: svg(
    <>
      <rect x="0" y="0" width="120" height="80" fill="#030208" />
      <circle cx="56" cy="44" r="34" fill="#fb923c" opacity="0.16" />
      <rect x="24" y="20" width="72" height="48" fill="#2a2440" />
      <rect x="24" y="14" width="72" height="8" fill="#433a5c" />
      <rect x="80" y="50" width="10" height="10" fill="#0b0a14" stroke="#2dd4bf" strokeWidth="1.5" />
      <ellipse cx="74" cy="36" rx="6" ry="5" fill="#166534" stroke="#4ade80" />
      <rect x="51" y="40" width="9" height="12" rx="3" fill="#60a5fa" />
      <circle cx="55.5" cy="36" r="4" fill="#fcd9b6" />
      <rect x="62" y="33" width="2" height="9" fill="#78350f" />
      <ellipse cx="63" cy="31" rx="2.5" ry="4" fill="#fb923c" />
      <rect x="32" y="54" width="12" height="8" rx="2" fill="#78350f" />
      <rect x="32" y="57" width="12" height="2" fill="#fbbf24" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
