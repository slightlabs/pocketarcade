import { svg, type GameMeta } from '../../registry/kit';

// A small heart, as a solved 5×5 nonogram.
const HEART = [0, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 0, 0, 0, 1, 0, 0];

const meta: GameMeta = {
  id: 'nonogram',
  category: 'puzzle',
  long: true,
  daily: true,
  title: 'Nonogram',
  description: 'Use the number clues to work out which cells are filled and reveal the hidden picture. Fill in the Picture Book of twenty-four drawings, from a heart to a castle, each coloured in when you solve it, with stars for solving without hints. Or try the daily grid, or a quick random pattern. Every grid can be solved by logic alone.',
  width: 360,
  height: 560,
  controls: { touch: 'Tap or drag along a row or column to fill; switch to Cross to mark blanks', keyboard: 'Arrows move, Space uses the tool, 1 fills, 2 crosses, 3 hint' },
  input: { track: true, noTap: true },
  variants: {
    label: 'Size',
    default: '8',
    choices: [
      { id: '5', label: '5×5', hint: 'A quick warm-up' },
      { id: '8', label: '8×8', hint: 'A proper puzzle' },
      { id: '10', label: '10×10', hint: 'A big pattern' },
    ],
  },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect x="44" y="26" width="60" height="60" fill="#e8edf6" />
      {HEART.map((v, i) => (v ? <rect key={i} x={44 + (i % 5) * 12 + 1} y={26 + Math.floor(i / 5) * 12 + 1} width="10" height="10" fill="#0f766e" /> : null))}
      {['1 1', '5', '5', '3', '1'].map((t, r) => (
        <text key={`r${r}`} x="40" y={35 + r * 12} fontSize="8" textAnchor="end" fill="#e6edf7" fontFamily="monospace">
          {t}
        </text>
      ))}
      {['2', '4', '4', '4', '2'].map((t, c) => (
        <text key={`c${c}`} x={50 + c * 12} y="21" fontSize="8" textAnchor="middle" fill="#e6edf7" fontFamily="monospace">
          {t}
        </text>
      ))}
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
