import { difficulty, svg, type GameMeta } from '../../registry/kit';

const stars: [number, number][] = [
  [42, 30],
  [70, 24],
  [56, 52],
  [86, 50],
];
const star = (x: number, y: number) =>
  Array.from({ length: 10 }, (_, k) => {
    const a = -Math.PI / 2 + (k * Math.PI) / 5;
    const r = k % 2 ? 3.4 : 8;
    return `${(x + Math.cos(a) * r).toFixed(1)},${(y + Math.sin(a) * r).toFixed(1)}`;
  }).join(' ');

const meta: GameMeta = {
  id: 'count-up',
  category: 'kids',
  long: true,
  also: ['brain', 'maths'],
  title: 'Count Up',
  description: 'Count the shapes in the picture and tap the right number. Walk the Counting Trail through twelve stages that add quick looks, adding up, "how many more" and making ten, with stars to collect, or play ten quick rounds.',
  width: 360,
  height: 580,
  controls: { touch: 'Tap the number that matches', keyboard: 'Type the number, or arrows and Space' },
  input: { track: true, noTap: true },
  variants: difficulty('Up to 5, nothing else to confuse', 'Up to 10, with other shapes', 'Up to 15, any colour counts'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect x="24" y="12" width="80" height="54" rx="6" fill="#ecfccb" />
      {stars.map(([x, y]) => (
        <polygon key={`s${x}`} points={star(x, y)} fill="#facc15" />
      ))}
      <circle cx="40" cy="54" r="5" fill="#3b82f6" />
      {[3, 4, 5].map((v, k) => (
        <g key={`b${v}`}>
          <rect x={30 + k * 24} y="72" width="20" height="16" rx="3" fill={v === 4 ? '#0f766e' : '#1e293b'} />
          <text x={40 + k * 24} y="84" fontSize="10" textAnchor="middle" fill="#e6edf7" fontWeight="800">
            {v}
          </text>
        </g>
      ))}
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
