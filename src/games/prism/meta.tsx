import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'prism',
  category: 'puzzle',
  daily: true,
  title: 'Prism',
  description: 'Daily light puzzle: flip mirrors, mix beams, light every target.',
  width: 480,
  height: 480,
  controls: { touch: 'Tap a mirror to flip it', keyboard: 'Arrows to move · Space to flip' },
  input: { track: true, precise: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect x="10" y="34" width="10" height="10" rx="2" fill="#1b2b55" />
      <rect x="58" y="6" width="10" height="10" rx="2" fill="#1b2b55" />
      <path d="M20 39 H63 V16" stroke="#f87171" strokeWidth="3" fill="none" />
      <path d="M63 39 V60 H92" stroke="#60a5fa" strokeWidth="3" fill="none" opacity="0.9" />
      <path d="M57 45 L69 33" stroke="#cbd5e1" strokeWidth="3" strokeLinecap="round" />
      <circle cx="98" cy="60" r="8" fill="none" stroke="#e879f9" strokeWidth="2.5" />
      <text x="98" y="63.5" fontSize="9" fontWeight="700" textAnchor="middle" fill="#e879f9" fontFamily="monospace">M</text>
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      description: 'Puzle de luz diario: gira espejos, mezcla rayos e ilumina todos los objetivos.',
      controls: { touch: 'Toca un espejo para girarlo', keyboard: 'Flechas para moverte · Espacio para girar' },
      scoreLabel: 'puntos',
    },
  },
};

export default meta;
