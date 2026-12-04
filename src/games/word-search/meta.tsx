import { difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'word-search',
  category: 'puzzle',
  daily: true,
  title: 'Word Search',
  description: 'Find the hidden words on a theme. Drag across the letters to circle them.',
  width: 360,
  height: 600,
  controls: { touch: 'Drag across a word, or tap its first and last letters', keyboard: 'Arrows move, Space marks the start and end, 0 for a hint' },
  input: { track: true, noTap: true },
  variants: difficulty('8×8, across and down', '10×10, with diagonals', '11×11, any direction'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect x="18" y="4" width="84" height="76" rx="4" fill="#f1f5f9" />
      <path d="M30 18H78" stroke="#4ade80" strokeWidth="11" strokeLinecap="round" opacity="0.5" />
      <path d="M30 32L66 68" stroke="#fbbf24" strokeWidth="11" strokeLinecap="round" opacity="0.5" />
      <text x="60" y="22" fontSize="11" fontWeight="700" fill="#0f172a" textAnchor="middle" letterSpacing="5" fontFamily="monospace">MOON</text>
      <text x="60" y="36" fontSize="11" fontWeight="700" fill="#0f172a" textAnchor="middle" letterSpacing="5" fontFamily="monospace">SKAE</text>
      <text x="60" y="50" fontSize="11" fontWeight="700" fill="#0f172a" textAnchor="middle" letterSpacing="5" fontFamily="monospace">RTUP</text>
      <text x="60" y="64" fontSize="11" fontWeight="700" fill="#0f172a" textAnchor="middle" letterSpacing="5" fontFamily="monospace">LIER</text>
      <text x="60" y="78" fontSize="11" fontWeight="700" fill="#0f172a" textAnchor="middle" letterSpacing="5" fontFamily="monospace">GOAN</text>
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      description: 'Encuentra las palabras ocultas de un tema. Arrastra sobre las letras para rodearlas.',
      controls: { touch: 'Arrastra sobre una palabra, o toca su primera y última letra', keyboard: 'Flechas para moverte, Espacio marca el inicio y el final, 0 para una pista' },
      scoreLabel: 'puntos',
      choices: {
        easy: { hint: '8×8, horizontal y vertical' },
        normal: { hint: '10×10, con diagonales' },
        hard: { hint: '11×11, en cualquier dirección' },
      },
    },
  },
};

export default meta;
