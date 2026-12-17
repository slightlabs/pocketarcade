import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'unravel',
  category: 'words',
  also: ['puzzle'],
  daily: true,
  long: true,
  title: 'Unravel',
  description: 'A word puzzle you take apart. Trace hidden words on a theme through a knitted grid; each one comes undone and the letters above it drop. Use every last letter to win. Sixty levels and a new puzzle every day, in English or Spanish.',
  width: 360,
  height: 640,
  controls: {
    touch: 'Drag through touching letters to spell a word',
    keyboard: 'Type a word and press Enter; 1 hint, 2 undo, 3 restart, 0 map',
  },
  input: { track: true, noTap: true, letters: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect width="120" height="80" fill="#3b1d33" />
      {['', 'KN', 'IOTS', 'WOOL'].map((row, y) =>
        [...row].map((ch, x) => (
          <g key={`${x}${y}`}>
            <rect x={12 + x * 18} y={4 + y * 18} width="16" height="16" rx="4" fill={['#fda4af', '#fcd34d', '#a7f3d0', '#c4b5fd'][(x + y) % 4]} />
            <text x={20 + x * 18} y={16 + y * 18} textAnchor="middle" fontSize="11" fontWeight="800" fill="#3b1d33">
              {ch}
            </text>
          </g>
        )),
      )}
      <path d="M20 66L38 66L56 66L74 66Q92 66 88 48Q84 30 96 24" fill="none" stroke="#fb7185" strokeWidth="3" strokeLinecap="round" />
      <circle cx="98" cy="20" r="13" fill="#fb7185" />
      <path d="M87 16Q98 10 109 18M86 22Q98 16 110 24M92 31Q100 22 108 28" fill="none" stroke="#be123c" strokeWidth="1.8" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
