import { difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'mahjong',
  category: 'cards',
  daily: true,
  title: 'Mahjong',
  description: 'Match pairs of free tiles to clear the stack. Every deal can be solved.',
  width: 360,
  height: 600,
  controls: { touch: 'Tap two matching free tiles', keyboard: '← → pick a free tile, Space selects, ↑ hint, ↓ undo, 0 shuffles' },
  input: { track: true, noTap: true },
  variants: difficulty('72 tiles', '108 tiles', '136 tiles'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect x="0" y="0" width="120" height="84" fill="#134e4a" />
      <rect x="23" y="23" width="24" height="32" rx="3" fill="#9a8f74" />
      <rect x="20" y="20" width="24" height="32" rx="3" fill="#fbf8ef" />
      <circle cx="32" cy="30" r="3.5" fill="#1d4ed8" />
      <circle cx="32" cy="42" r="3.5" fill="#b91c1c" />
      <rect x="51" y="19" width="24" height="32" rx="3" fill="#9a8f74" />
      <rect x="48" y="16" width="24" height="32" rx="3" fill="#fde68a" />
      <text x="60" y="38" fontSize="16" fontWeight="700" fill="#b91c1c" textAnchor="middle">中</text>
      <rect x="79" y="23" width="24" height="32" rx="3" fill="#9a8f74" />
      <rect x="76" y="20" width="24" height="32" rx="3" fill="#fbf8ef" />
      <rect x="86" y="25" width="4" height="22" rx="2" fill="#15803d" />
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      description: 'Empareja fichas libres iguales para despejar la pila. Todas las partidas tienen solución.',
      controls: { touch: 'Toca dos fichas libres iguales', keyboard: '← → eligen una ficha libre, Espacio la marca, ↑ pista, ↓ deshace, 0 mezcla' },
      scoreLabel: 'puntos',
      choices: {
        easy: { hint: '72 fichas' },
        normal: { hint: '108 fichas' },
        hard: { hint: '136 fichas' },
      },
    },
  },
};

export default meta;
