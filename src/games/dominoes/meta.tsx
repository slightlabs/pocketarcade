import { opponent, opponentEs, svg, type GameMeta } from '../../registry/kit';

const pip = (x: number, y: number, k: number) => <circle key={k} cx={x} cy={y} r="1.5" fill="#111827" />;
const tile = (x: number, y: number, h: boolean, pips: [number, number][], key: string) => (
  <g key={key}>
    <rect x={x} y={y} width={h ? 24 : 12} height={h ? 12 : 24} rx="2" fill="#f8f5ec" stroke="#a8a29e" strokeWidth="0.6" />
    {h ? <line x1={x + 12} y1={y + 2} x2={x + 12} y2={y + 10} stroke="#a8a29e" strokeWidth="0.6" /> : <line x1={x + 2} y1={y + 12} x2={x + 10} y2={y + 12} stroke="#a8a29e" strokeWidth="0.6" />}
    {pips.map(([px, py], k) => pip(x + px, y + py, k))}
  </g>
);

const meta: GameMeta = {
  id: 'dominoes',
  category: 'board',
  title: 'Dominoes',
  description: 'Match tiles to the open ends, draw from the boneyard when stuck and go out first. First to 100 points wins.',
  width: 360,
  height: 580,
  controls: { touch: 'Tap a ringed tile; if it fits both ends, pick Left or Right; Draw or Pass when stuck', keyboard: 'Arrows pick a tile, Space plays it, 1/2 choose the end, Space draws or passes' },
  input: { track: true, noTap: true },
  variants: opponent('Plays any tile that fits', 'Dumps its heaviest tiles', 'Remembers what you lack and blocks you'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect x="10" y="10" width="108" height="76" rx="8" fill="#14532d" />
      {tile(18, 30, true, [[6, 6], [16, 3], [20, 9]], 'a')}
      {tile(42, 24, false, [[3, 3], [9, 3], [3, 9], [9, 9], [6, 6], [3, 15], [9, 15], [3, 21], [9, 21], [6, 18]], 'b')}
      {tile(54, 30, true, [[3, 3], [9, 9], [15, 3], [21, 9], [15, 9], [21, 3]], 'c')}
      {tile(78, 30, true, [[3, 3], [9, 9], [6, 6], [18, 6]], 'd')}
      {tile(30, 58, false, [[6, 6], [3, 15], [9, 21]], 'e')}
      {tile(50, 58, false, [[3, 3], [9, 9], [3, 15], [9, 15], [3, 21], [9, 21]], 'f')}
      {tile(70, 58, false, [[6, 6], [6, 18]], 'g')}
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      title: 'Dominó',
      description: 'Coloca fichas que encajen en los extremos, roba del montón si no puedes y quédate sin fichas antes. Gana quien llega a 100.',
      controls: { touch: 'Toca una ficha con anillo; si encaja en los dos lados, elige Izquierda o Derecha; Robar o Pasar si no puedes', keyboard: 'Flechas eligen ficha, Espacio la juega, 1/2 eligen el extremo, Espacio roba o pasa' },
      scoreLabel: 'puntos',
      ...opponentEs('Juega cualquier ficha que encaje', 'Se quita primero las fichas más pesadas', 'Recuerda lo que te falta y te cierra'),
    },
  },
};

export default meta;
