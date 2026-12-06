import { opponent, opponentEs, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'reversi',
  category: 'board',
  title: 'Reversi',
  description: 'Trap your opponent’s discs between yours to flip them. Most discs when the board fills wins.',
  width: 360,
  height: 500,
  controls: { touch: 'Tap a square to place a disc', keyboard: 'Arrows move, Space places' },
  input: { track: true, noTap: true },
  variants: opponent('Grabs the most discs', 'Thinks two moves ahead', 'Thinks four moves ahead'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect x="28" y="8" width="64" height="64" rx="4" fill="#0f5132" />
      {[
        [3, 3, 2], [3, 4, 1], [4, 3, 1], [4, 4, 1], [2, 4, 1], [4, 5, 2], [5, 3, 2], [2, 2, 2],
      ].map(([r, c, s]) => (
        <circle key={`${r}${c}`} cx={32 + c! * 8} cy={12 + r! * 8} r="3.4" fill={s === 1 ? '#111827' : '#f8fafc'} stroke="#64748b" strokeWidth="0.6" />
      ))}
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      description: 'Atrapa las fichas del rival entre las tuyas para darles la vuelta. Gana quien tenga más al llenarse el tablero.',
      controls: { touch: 'Toca una casilla para poner una ficha', keyboard: 'Flechas para moverte, Espacio coloca' },
      scoreLabel: 'puntos',
      ...opponentEs('Se lleva las más fichas que puede', 'Piensa dos jugadas por delante', 'Piensa cuatro jugadas por delante'),
    },
  },
};

export default meta;
