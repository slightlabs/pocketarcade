import { opponent, opponentEs, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'chess',
  category: 'board',
  title: 'Chess',
  description: 'The full game: castling, en passant, promotion, checkmate and every draw rule. Against the computer or a friend.',
  width: 360,
  height: 520,
  controls: { touch: 'Tap a piece, then a highlighted square', keyboard: 'Arrows move, Space picks a piece and its square, 0 cancels, 1–4 choose a promotion' },
  input: { track: true, noTap: true },
  variants: opponent('A beginner', 'Looks two moves ahead', 'Looks three moves ahead, plus captures'),
  scoreLabel: 'points',
  preview: svg(
    <>
      {Array.from({ length: 64 }, (_, i) => {
        const r = Math.floor(i / 8);
        const c = i % 8;
        return <rect key={i} x={28 + c * 8} y={8 + r * 8} width="8" height="8" fill={(r + c) % 2 ? '#7a9a5c' : '#e9edd0'} />;
      })}
      <text x="47" y="46" fontSize="17" textAnchor="middle" fill="#fff" stroke="#1f2937" strokeWidth="0.8">♞︎</text>
      <text x="74" y="38" fontSize="17" textAnchor="middle" fill="#111827" stroke="#e5e7eb" strokeWidth="0.8">♛︎</text>
      <text x="62" y="70" fontSize="15" textAnchor="middle" fill="#fff" stroke="#1f2937" strokeWidth="0.8">♚︎</text>
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      title: 'Ajedrez',
      description: 'El juego completo: enroque, al paso, coronación, jaque mate y todas las tablas. Contra el ordenador o con alguien.',
      controls: { touch: 'Toca una pieza y luego una casilla marcada', keyboard: 'Flechas para moverte, Espacio elige pieza y casilla, 0 cancela, 1–4 eligen la coronación' },
      scoreLabel: 'puntos',
      ...opponentEs('Principiante', 'Mira dos jugadas por delante', 'Mira tres jugadas por delante, y las capturas'),
    },
  },
};

export default meta;
