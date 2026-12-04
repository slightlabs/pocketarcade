import { difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'lumen-ward',
  category: 'strategy',
  title: 'Lumen Ward',
  description: 'Build towers that shape the maze, and keep the shadows from your lantern for twenty waves.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Pick a tower, then tap the board to build. Tap a tower to upgrade or sell it',
    keyboard: 'Arrows move, 1–4 build, 5 upgrades, 0 sells, Space starts the wave or changes speed',
  },
  input: { track: true, noTap: true },
  variants: difficulty('More lives and gold', 'A fair fight', 'Tough shadows, fewer lives'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect x="0" y="0" width="120" height="80" fill="#0e1a3a" />
      <path d="M60 4V26H22V48H98V68H60" stroke="#a78bfa" strokeWidth="3" strokeDasharray="3 4" fill="none" opacity="0.7" />
      <rect x="36" y="30" width="14" height="14" rx="3" fill="#1e2b52" />
      <path d="M43 32L49 42H37Z" fill="#2dd4bf" />
      <rect x="70" y="30" width="14" height="14" rx="3" fill="#1e2b52" />
      <circle cx="77" cy="37" r="4.5" fill="none" stroke="#a78bfa" strokeWidth="2" />
      <rect x="70" y="52" width="14" height="14" rx="3" fill="#1e2b52" />
      <path d="M77 53L82 59L77 65L72 59Z" fill="#fbbf24" />
      <circle cx="30" cy="48" r="5" fill="#1e1b4b" stroke="#a78bfa" strokeWidth="1.5" />
      <circle cx="60" cy="72" r="7" fill="#fde047" opacity="0.35" />
      <rect x="57" y="67" width="6" height="10" rx="2" fill="#fde047" />
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      description: 'Construye torres que dan forma al laberinto y aleja las sombras de tu farol durante veinte oleadas.',
      controls: {
        touch: 'Elige una torre y toca el tablero para construirla. Toca una torre para mejorarla o venderla',
        keyboard: 'Flechas para moverte, 1–4 construyen, 5 mejora, 0 vende, Espacio empieza la oleada o cambia la velocidad',
      },
      scoreLabel: 'puntos',
      choices: {
        easy: { hint: 'Más vidas y oro' },
        normal: { hint: 'Una lucha igualada' },
        hard: { hint: 'Sombras duras, menos vidas' },
      },
    },
  },
};

export default meta;
