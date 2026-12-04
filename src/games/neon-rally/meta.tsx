import { C, difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'neon-rally',
  category: 'arcade',
  title: 'Neon Rally',
  description: 'Race three rivals through traffic for the cup. Three tracks, three nitros each.',
  width: 480,
  height: 640,
  controls: { touch: 'Drag anywhere to steer, tap Nitro for a boost', keyboard: '← → steer, Space or ↑ for nitro' },
  input: { track: true, noTap: true, pad: { action: 'Nitro' } },
  variants: difficulty('Slower rivals, light traffic', 'A fair fight', 'Fast rivals, heavy traffic'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect x="0" y="0" width="120" height="80" fill="#166534" />
      <rect x="34" y="0" width="52" height="80" fill="#334155" />
      <rect x="30" y="0" width="4" height="80" fill="#ef4444" />
      <rect x="86" y="0" width="4" height="80" fill="#ef4444" />
      <rect x="59" y="4" width="2" height="12" fill="#e2e8f0" />
      <rect x="59" y="30" width="2" height="12" fill="#e2e8f0" />
      <rect x="59" y="56" width="2" height="12" fill="#e2e8f0" />
      <rect x="68" y="12" width="12" height="20" rx="3" fill="#e879f9" />
      <rect x="42" y="46" width="12" height="20" rx="3" fill={C.cyan} />
      <rect x="47" y="46" width="2" height="20" fill="#f8fafc" />
      <rect x="45" y="66" width="6" height="8" fill={C.amber} />
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      description: 'Corre contra tres rivales entre el tráfico para ganar la copa. Tres circuitos, tres nitros en cada uno.',
      controls: { touch: 'Arrastra en cualquier sitio para girar, toca Nitro para acelerar', keyboard: '← → giran, Espacio o ↑ para el nitro' },
      scoreLabel: 'puntos',
      choices: {
        easy: { hint: 'Rivales más lentos, poco tráfico' },
        normal: { hint: 'Una carrera igualada' },
        hard: { hint: 'Rivales rápidos, mucho tráfico' },
      },
    },
  },
};

export default meta;
