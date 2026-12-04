import { C, difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'balance-bench',
  category: 'brain',
  title: 'Balance Bench',
  description: 'Algebra with pictures: read the balanced scales and work out what each shape weighs.',
  width: 400,
  height: 700,
  controls: { touch: 'Tap a shape below the scales, tap its weight, then Check', keyboard: '← → pick a shape · 1–9 its weight · Space checks' },
  input: { track: true, noTap: true },
  variants: difficulty('Two or three shapes, a clear place to start', 'Three shapes; later, shapes on both sides', 'Up to four shapes; compare scales to crack them'),
  scoreLabel: 'points',
  preview: svg(
    <>
      {[22, 54].map((y) => (
        <g key={y}>
          <path d={`M60 ${y + 2}l7 14h-14z`} fill="#33415f" />
          <rect x="16" y={y} width="88" height="3" rx="1.5" fill="#8a9bbd" />
        </g>
      ))}
      <path d="M26 20l5-9 5 9z" fill={C.amber} />
      <path d="M38 20l5-9 5 9z" fill={C.amber} />
      <path d="M80 11h8l2 9h-12z" fill="#64748b" />
      <text x="84" y="19" textAnchor="middle" fontSize="7" fontWeight="800" fill="#f8fafc" fontFamily="monospace">10</text>
      <path d="M26 52l5-9 5 9z" fill={C.amber} />
      <circle cx="43" cy="47.5" r="4.5" fill={C.cyan} />
      <path d="M80 43h8l2 9h-12z" fill="#64748b" />
      <text x="84" y="51" textAnchor="middle" fontSize="7" fontWeight="800" fill="#f8fafc" fontFamily="monospace">8</text>
      <circle cx="52" cy="73" r="3.5" fill={C.cyan} />
      <text x="66" y="76" textAnchor="middle" fontSize="8" fontWeight="800" fill={C.amber} fontFamily="monospace">=?</text>
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      description: 'Álgebra con dibujos: lee las balanzas en equilibrio y descubre cuánto pesa cada figura.',
      controls: { touch: 'Toca una figura bajo las balanzas, luego su peso y Comprobar', keyboard: '← → eligen figura · 1–9 su peso · Espacio comprueba' },
      scoreLabel: 'puntos',
      choices: {
        easy: { hint: 'Dos o tres figuras, con un punto de partida claro' },
        normal: { hint: 'Tres figuras; más adelante, figuras en ambos lados' },
        hard: { hint: 'Hasta cuatro figuras; compara balanzas para resolverlas' },
      },
    },
  },
};

export default meta;
