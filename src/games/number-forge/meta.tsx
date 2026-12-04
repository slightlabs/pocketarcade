import { C, difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'number-forge',
  category: 'brain',
  daily: true,
  title: 'Number Forge',
  description: 'Combine six numbers with + − × ÷ to hit the target. Five rounds, or a daily set.',
  width: 400,
  height: 640,
  controls: { touch: 'Tap a number, an operation, then another number', keyboard: '1–6 pick numbers · arrows and Space for everything else · 0 undoes' },
  input: { track: true, noTap: true },
  variants: difficulty('Small numbers, targets up to 60', 'Targets 101–500 with big numbers', 'Targets up to 999, one big number'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect x="30" y="6" width="60" height="22" rx="5" fill={C.panel} />
      <text x="60" y="22" textAnchor="middle" fontSize="15" fontWeight="800" fill={C.amber} fontFamily="monospace">347</text>
      {[25, 7, 3, 8, 50, 2].map((n, i) => (
        <g key={i}>
          <rect x={22 + (i % 3) * 27} y={34 + Math.floor(i / 3) * 21} width="23" height="17" rx="3" fill={i === 1 ? '#134e4a' : C.panel} stroke={i === 1 ? C.cyan : 'none'} />
          <text x={33.5 + (i % 3) * 27} y={46.5 + Math.floor(i / 3) * 21} textAnchor="middle" fontSize="10" fontWeight="700" fill={C.text} fontFamily="monospace">{n}</text>
        </g>
      ))}
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      description: 'Combina seis números con + − × ÷ para llegar al objetivo. Cinco rondas, o la serie diaria.',
      controls: { touch: 'Toca un número, una operación y otro número', keyboard: '1–6 eligen números · flechas y Espacio para lo demás · 0 deshace' },
      scoreLabel: 'puntos',
      choices: {
        easy: { hint: 'Números pequeños, objetivos hasta 60' },
        normal: { hint: 'Objetivos de 101 a 500 con números grandes' },
        hard: { hint: 'Objetivos hasta 999, un solo número grande' },
      },
    },
  },
};

export default meta;
