import { difficulty, svg, type GameMeta } from '../../registry/kit';

const fan: [string, string, string][] = [
  ['Q', '♠', '#0f172a'],
  ['A', '♥', '#dc2626'],
  ['7', '♥', '#dc2626'],
  ['2', '♣', '#0f172a'],
];

const meta: GameMeta = {
  id: 'hearts',
  category: 'cards',
  title: 'Hearts',
  description: 'Dodge the hearts and the Queen of Spades in this four-player trick game against the computer. Lowest score wins.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap cards to pick three to pass, then tap a card to play it', keyboard: 'Arrows pick a card, Space selects or plays, Up passes' },
  input: { track: true, noTap: true },
  variants: difficulty('Relaxed computer players', 'Sensible play', 'Sharper passing and play'),
  scoreLabel: 'points',
  preview: svg(
    <>
      {fan.map(([r, s, col], k) => (
        <g key={`f${k}`} transform={`rotate(${(k - 1.5) * 12} 60 90)`}>
          <rect x="49" y="22" width="22" height="32" rx="3" fill="#f8fafc" stroke="#94a3b8" strokeWidth="0.6" />
          <text x="52" y="31" fontSize="8" fill={col} fontWeight="800">
            {r}
          </text>
          <text x="60" y="46" fontSize="11" textAnchor="middle" fill={col}>
            {s}
          </text>
        </g>
      ))}
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      title: 'Corazones',
      description: 'Esquiva los corazones y la reina de picas en este juego de bazas para cuatro contra el ordenador. Gana la puntuación más baja.',
      controls: { touch: 'Toca tres cartas para pasarlas y luego toca una carta para jugarla', keyboard: 'Flechas eligen carta, Espacio selecciona o juega, Arriba pasa' },
      scoreLabel: 'puntos',
      choices: { easy: { hint: 'Rivales tranquilos' }, normal: { hint: 'Juego sensato' }, hard: { hint: 'Pases y jugadas más afinados' } },
    },
  },
};

export default meta;
