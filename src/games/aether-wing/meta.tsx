import { difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'aether-wing',
  category: 'arcade',
  long: true,
  title: 'Aether Wing',
  description: 'A vertical shooter across five stages, from coral seas to the starfall rim, each ending in a bullet-storm boss. Power up, chain medals, drop bombs and choose an upgrade after every stage. Saves each stage.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Drag anywhere to fly; you fire on your own; tap BOMB to clear the screen',
    keyboard: 'Arrows fly, Space drops a bomb',
  },
  input: { track: true, noTap: true },
  stages: 5,
  variants: difficulty('Slower bullets, an extra ship', 'The full storm', 'Faster, denser fire'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect x="0" y="0" width="120" height="80" fill="#0e7490" />
      <ellipse cx="30" cy="20" rx="16" ry="10" fill="#16a34a" />
      <ellipse cx="95" cy="62" rx="14" ry="9" fill="#16a34a" />
      <path d="M60 52L70 70L60 66L50 70Z" fill="#f8fafc" />
      <path d="M48 70L60 60L72 70" fill="#1e3a8a" />
      <rect x="58" y="22" width="2" height="10" fill="#7dd3fc" />
      <rect x="54" y="34" width="2" height="10" fill="#7dd3fc" />
      <rect x="64" y="34" width="2" height="10" fill="#7dd3fc" />
      <circle cx="60" cy="14" r="8" fill="#e11d48" />
      <circle cx="40" cy="30" r="2.5" fill="#fecdd3" />
      <circle cx="80" cy="28" r="2.5" fill="#fecdd3" />
      <circle cx="74" cy="40" r="2.5" fill="#fecdd3" />
      <circle cx="46" cy="44" r="2.5" fill="#fecdd3" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
