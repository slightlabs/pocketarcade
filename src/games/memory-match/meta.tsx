import { difficulty, svg, type GameMeta } from '../../registry/kit';

const cards: [number, number, string | null][] = [
  [30, 18, null],
  [56, 18, '#f87171'],
  [82, 18, null],
  [30, 52, '#fbbf24'],
  [56, 52, null],
  [82, 52, '#f87171'],
];

const meta: GameMeta = {
  id: 'memory-match',
  category: 'kids',
  title: 'Memory Match',
  description: 'Turn over two cards at a time and remember where the shapes are to find every pair.',
  width: 360,
  height: 560,
  controls: { touch: 'Tap a card to turn it over', keyboard: 'Arrows move, Space turns a card' },
  input: { track: true, noTap: true },
  variants: difficulty('6 pairs', '8 pairs', '10 pairs'),
  scoreLabel: 'points',
  preview: svg(
    <>
      {cards.map(([x, y, c]) => (
        <g key={`m${x}-${y}`}>
          <rect x={x} y={y} width="22" height="28" rx="4" fill={c ? '#f8fafc' : '#3b5bdb'} />
          {c ? <circle cx={x + 11} cy={y + 14} r="7" fill={c} /> : <rect x={x + 3} y={y + 3} width="16" height="22" rx="2.5" fill="none" stroke="rgba(255,255,255,0.4)" />}
        </g>
      ))}
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      title: 'Parejas',
      description: 'Da la vuelta a dos cartas cada vez y recuerda dónde están las figuras para encontrar todas las parejas.',
      controls: { touch: 'Toca una carta para darle la vuelta', keyboard: 'Flechas para moverte, Espacio da la vuelta' },
      scoreLabel: 'puntos',
      choices: { easy: { hint: '6 parejas' }, normal: { hint: '8 parejas' }, hard: { hint: '10 parejas' } },
    },
  },
};

export default meta;
