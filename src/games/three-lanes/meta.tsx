import { difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'three-lanes',
  category: 'strategy',
  title: 'Three Lanes',
  description: 'A card duel of bluffing and budgeting: nine cards, three lanes, one hidden play a round.',
  width: 360,
  height: 640,
  controls: { touch: 'Tap a card, then tap a lane', keyboard: '1–9 pick a card, ← → pick a lane, Space plays it' },
  input: { track: true, noTap: true },
  variants: difficulty('Plays loosely', 'Weighs its options', 'Reads the whole hand'),
  scoreLabel: 'points',
  preview: svg(
    <>
      {[0, 1, 2].map((i) => (
        <rect key={i} x={10 + i * 35} y="4" width="30" height="72" rx="5" fill={i === 2 ? '#1a1838' : '#111d3d'} stroke={i === 0 ? '#2dd4bf' : i === 1 ? '#fb923c' : '#334155'} strokeWidth="1.5" />
      ))}
      <rect x="16" y="10" width="18" height="13" rx="3" fill="#7c2d12" />
      <rect x="51" y="10" width="18" height="13" rx="3" fill="#7c2d12" />
      <rect x="51" y="25" width="18" height="13" rx="3" fill="#7c2d12" />
      <rect x="16" y="56" width="18" height="13" rx="3" fill="#0f766e" />
      <rect x="16" y="41" width="18" height="13" rx="3" fill="#0f766e" />
      <rect x="86" y="56" width="18" height="13" rx="3" fill="#0f766e" />
      <text x="25" y="20" fontSize="9" fontWeight="800" fill="#fff" textAnchor="middle">4</text>
      <text x="25" y="66" fontSize="9" fontWeight="800" fill="#fff" textAnchor="middle">9</text>
      <text x="25" y="51" fontSize="9" fontWeight="800" fill="#fff" textAnchor="middle">2</text>
      <text x="60" y="20" fontSize="9" fontWeight="800" fill="#fff" textAnchor="middle">8</text>
      <text x="60" y="35" fontSize="9" fontWeight="800" fill="#fff" textAnchor="middle">5</text>
      <text x="95" y="66" fontSize="9" fontWeight="800" fill="#fff" textAnchor="middle">1</text>
      <text x="95" y="42" fontSize="9" fill="#c4b5fd" textAnchor="middle">☾</text>
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      description: 'Un duelo de cartas de faroles y cálculo: nueve cartas, tres carriles y una jugada oculta por ronda.',
      controls: { touch: 'Toca una carta y luego un carril', keyboard: '1–9 eligen carta, ← → eligen carril, Espacio la juega' },
      scoreLabel: 'puntos',
      choices: {
        easy: { hint: 'Juega a lo loco' },
        normal: { hint: 'Sopesa sus opciones' },
        hard: { hint: 'Lee toda la mano' },
      },
    },
  },
};

export default meta;
