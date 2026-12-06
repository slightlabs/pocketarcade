import { opponent, opponentEs, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'four-row',
  category: 'board',
  title: 'Four in a Row',
  description: 'Drop discs and line up four before your opponent does. Beat the computer game after game, or play a friend.',
  width: 360,
  height: 480,
  controls: { touch: 'Tap a column to drop a disc', keyboard: '← → pick a column, Space drops (or 1–7)' },
  input: { track: true, noTap: true },
  variants: opponent('A relaxed computer', 'Thinks a few moves ahead', 'Thinks six moves ahead'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect x="22" y="10" width="76" height="66" rx="6" fill="#1d3d8f" />
      {[0, 1, 2, 3, 4, 5, 6].flatMap((c) =>
        [0, 1, 2, 3, 4, 5].map((r) => {
          const gold = (r === 5 && c < 4) || (r === 4 && c === 2);
          const teal = (r === 4 && (c === 0 || c === 1 || c === 3)) || (r === 3 && c === 1);
          return <circle key={`${c}${r}`} cx={28.5 + c * 10.5} cy={16 + r * 10.5} r="4.2" fill={gold ? '#fbbf24' : teal ? '#2dd4bf' : '#0b1530'} />;
        }),
      )}
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      title: 'Cuatro en Raya',
      description: 'Deja caer fichas y alinea cuatro antes que tu rival. Vence al ordenador partida tras partida, o juega con alguien.',
      controls: { touch: 'Toca una columna para soltar una ficha', keyboard: '← → eligen columna, Espacio suelta (o 1–7)' },
      scoreLabel: 'puntos',
      ...opponentEs('Un ordenador tranquilo', 'Piensa unas jugadas por delante', 'Piensa seis jugadas por delante'),
    },
  },
};

export default meta;
