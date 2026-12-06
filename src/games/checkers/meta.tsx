import { opponent, opponentEs, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'checkers',
  category: 'board',
  title: 'Checkers',
  description: 'Jump your opponent’s pieces diagonally and crown your own as kings. Captures are compulsory.',
  width: 360,
  height: 500,
  controls: { touch: 'Tap a piece, then where it goes (each hop of a multi-jump)', keyboard: 'Arrows move, Space picks a piece and its squares, 0 cancels' },
  input: { track: true, noTap: true },
  variants: opponent('Makes mistakes', 'Thinks four moves ahead', 'Thinks six moves ahead'),
  scoreLabel: 'points',
  preview: svg(
    <>
      {Array.from({ length: 64 }, (_, i) => {
        const r = Math.floor(i / 8);
        const c = i % 8;
        return <rect key={i} x={28 + c * 8} y={8 + r * 8} width="8" height="8" fill={(r + c) % 2 ? '#8b5a2b' : '#ead7b0'} />;
      })}
      {[
        [0, 1, 0], [0, 5, 0], [1, 2, 0], [2, 3, 0], [5, 0, 1], [5, 4, 1], [6, 1, 1], [7, 6, 1], [3, 4, 1],
      ].map(([r, c, red]) => (
        <circle key={`p${r}${c}`} cx={32 + c! * 8} cy={12 + r! * 8} r="3.2" fill={red ? '#dc2626' : '#f1f5f9'} stroke={red ? '#7f1d1d' : '#64748b'} strokeWidth="0.6" />
      ))}
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      title: 'Damas',
      description: 'Salta en diagonal sobre las piezas del rival y corona las tuyas. Comer es obligatorio.',
      controls: { touch: 'Toca una pieza y luego adónde va (cada salto si come varias)', keyboard: 'Flechas para moverte, Espacio elige pieza y casillas, 0 cancela' },
      scoreLabel: 'puntos',
      ...opponentEs('Comete errores', 'Piensa cuatro jugadas por delante', 'Piensa seis jugadas por delante'),
    },
  },
};

export default meta;
