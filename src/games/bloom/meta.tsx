import { difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'bloom',
  category: 'strategy',
  title: 'Bloom',
  description: 'Plant seeds and let the garden grow your way. Outgrow the computer to win.',
  width: 360,
  height: 600,
  controls: { touch: 'Tap soil to preview, tap again to plant', keyboard: 'Arrows move, Space plants, 0 undoes' },
  input: { track: true, noTap: true },
  variants: difficulty('A relaxed gardener', 'Plans each round', 'Thinks a round ahead'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect x="14" y="2" width="92" height="76" rx="6" fill="#132a1f" />
      {[0, 1, 2, 3].map((r) =>
        [0, 1, 2, 3, 4].map((c) => <rect key={`${c}${r}`} x={18 + c * 17.6} y={6 + r * 17.6} width="15" height="15" rx="3" fill={(r + c) % 2 ? '#2a211c' : '#33281f'} />),
      )}
      {[
        [0, 0, '#2dd4bf'],
        [1, 0, '#2dd4bf'],
        [0, 1, '#2dd4bf'],
        [1, 1, '#2dd4bf'],
        [2, 2, '#2dd4bf'],
        [4, 0, '#fb7185'],
        [3, 1, '#fb7185'],
        [4, 1, '#fb7185'],
        [3, 3, '#fb7185'],
        [4, 3, '#fb7185'],
      ].map(([c, r, f]) => (
        <circle key={`f${c}${r}`} cx={25.5 + (c as number) * 17.6} cy={13.5 + (r as number) * 17.6} r="5.5" fill={f as string} />
      ))}
      <rect x="88.4" y="41.2" width="15" height="15" rx="3" fill="#475569" />
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      description: 'Planta semillas y deja que el jardín crezca a tu manera. Supera a la máquina para ganar.',
      controls: { touch: 'Toca la tierra para ver la jugada, toca otra vez para plantar', keyboard: 'Flechas para moverte, Espacio planta, 0 deshace' },
      scoreLabel: 'puntos',
      choices: {
        easy: { hint: 'Una jardinera relajada' },
        normal: { hint: 'Planea cada ronda' },
        hard: { hint: 'Piensa una ronda por delante' },
      },
    },
  },
};

export default meta;
