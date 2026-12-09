import { difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'hollow-swarm',
  category: 'arcade',
  title: 'Hollow Swarm',
  description: 'Survive fifteen minutes against a glowing horde. Your weapons fire themselves; choose an upgrade every level.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Drag anywhere to move. Tap a card to pick an upgrade',
    keyboard: 'Arrows or WASD move, 1–3 or arrows and Space pick an upgrade',
  },
  input: { track: true, noTap: true },
  variants: difficulty('Fewer, softer foes', 'The full swarm', 'More of them, and they bite harder'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect x="0" y="0" width="120" height="80" fill="#07060f" />
      <circle cx="60" cy="40" r="22" fill="#fde047" opacity="0.15" />
      <circle cx="60" cy="40" r="26" fill="none" stroke="#fde047" strokeWidth="1.5" opacity="0.5" />
      <circle cx="60" cy="40" r="6" fill="#fde047" />
      <circle cx="80" cy="34" r="3" fill="#e9d5ff" />
      <circle cx="42" cy="50" r="3" fill="#e9d5ff" />
      <path d="M66 38L96 22" stroke="#67e8f9" strokeWidth="2" />
      <circle cx="100" cy="20" r="5" fill="#7c3aed" stroke="#c4b5fd" />
      <circle cx="18" cy="18" r="5" fill="#7c3aed" stroke="#c4b5fd" />
      <circle cx="24" cy="64" r="6" fill="#be185d" stroke="#f9a8d4" />
      <circle cx="98" cy="62" r="8" fill="#9a3412" stroke="#fdba74" />
      <circle cx="14" cy="40" r="4" fill="#7c3aed" stroke="#c4b5fd" />
      <circle cx="104" cy="44" r="4" fill="#7c3aed" stroke="#c4b5fd" />
      <path d="M44 70L47 66L50 70L47 74Z" fill="#67e8f9" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
