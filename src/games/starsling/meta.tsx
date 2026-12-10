import { difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'starsling',
  category: 'puzzle',
  long: true,
  title: 'Starsling',
  description: 'Forty gravity-slingshot puzzles across four sectors of space. Pull back to fling your probe, let planets bend its path, and reach the beacon; gather every crystal on the way for three stars. Orbiting moons, black holes, asteroid fields and wormholes join as you go.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Drag back anywhere and let go to launch; tap during flight to boost',
    keyboard: 'Left/Right aim, Up/Down power, Space launches (and boosts in flight), E for levels',
  },
  input: { track: true, noTap: true },
  variants: difficulty('Longer preview, bigger beacon, two boosts', 'A fair flight', 'Short preview, small beacon'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#0b1026" />
      <circle cx="20" cy="12" r="0.8" fill="#fff" />
      <circle cx="96" cy="20" r="0.8" fill="#fff" />
      <circle cx="70" cy="66" r="0.8" fill="#fff" />
      <circle cx="56" cy="38" r="14" fill="#7c3aed" />
      <ellipse cx="56" cy="38" rx="24" ry="6" fill="none" stroke="#c4b5fd" strokeWidth="1.5" transform="rotate(-20 56 38)" />
      <path d="M60 76Q20 50 40 20T100 14" fill="none" stroke="#7dd3fc" strokeWidth="1.5" strokeDasharray="3 2" />
      <path d="M36 24l3 3-3 3-3-3z" fill="#facc15" />
      <circle cx="100" cy="14" r="6" fill="none" stroke="#86efac" strokeWidth="1.5" />
      <circle cx="100" cy="14" r="2" fill="#22c55e" />
      <path d="M60 74l4-8 4 8z" fill="#e2e8f0" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
