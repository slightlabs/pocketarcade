import { difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'anagram-rush',
  category: 'words',
  daily: true,
  title: 'Anagram Rush',
  description: 'Make as many words as you can from six letters. Find a six-letter word to reach the next round.',
  width: 360,
  height: 600,
  controls: { touch: 'Tap letters, then Enter; Mix shuffles them', keyboard: 'Type a word, Enter or Space to score it, Backspace erases, 0 mixes, 1 next round' },
  input: { track: true, noTap: true, letters: true },
  variants: difficulty('2:30 a round', '2:00 a round', '1:30 a round'),
  scoreLabel: 'points',
  preview: svg(
    <>
      {[...'NTAPLE'].map((c, i) => (
        <g key={i}>
          <rect x={9 + i * 17.5} y="44" width="15" height="17" rx="3" fill="#f1e9d2" />
          <text x={16.5 + i * 17.5} y="57" fontSize="11" fontWeight="800" fill="#1b1b2f" textAnchor="middle" fontFamily="sans-serif">
            {c}
          </text>
        </g>
      ))}
      <text x="60" y="26" fontSize="14" fontWeight="800" fill="#e6edf7" textAnchor="middle" fontFamily="sans-serif" letterSpacing="2">
        PLANE
      </text>
      <rect x="12" y="6" width="96" height="4" rx="2" fill="#16264d" />
      <rect x="12" y="6" width="60" height="4" rx="2" fill="#fbbf24" />
    </>,
  ),
  load: () => import('./index'),
};

export default meta;
