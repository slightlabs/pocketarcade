import { C, difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'orbit-hop',
  category: 'arcade',
  title: 'Orbit Hop',
  description: 'Time your launch and hop from orbit to orbit.',
  width: 480,
  height: 640,
  controls: { touch: 'Tap anywhere to launch', keyboard: 'Space or ↑ to launch' },
  input: { tapOnDown: true },
  variants: difficulty('Bigger orbits, slower spin', 'Gaps widen as you climb', 'Tight orbits, fast spin'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <circle cx="38" cy="58" r="20" fill="none" stroke="#9fb0d0" strokeOpacity="0.4" strokeDasharray="3 3" />
      <circle cx="38" cy="58" r="9" fill={C.cyan} />
      <circle cx="86" cy="24" r="16" fill="none" stroke="#9fb0d0" strokeOpacity="0.4" strokeDasharray="3 3" />
      <circle cx="86" cy="24" r="7" fill={C.amber} />
      <path d="M52 44 L72 32" stroke={C.cyan} strokeWidth="2" strokeDasharray="2 3" />
      <path d="M73 27 l4 4 l-4 4 l-4 -4 z" fill={C.text} />
      <circle cx="20" cy="14" r="1" fill={C.text} />
      <circle cx="106" cy="66" r="1" fill={C.text} />
      <circle cx="64" cy="70" r="1" fill={C.text} />
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      description: 'Calcula el momento del salto y pasa de órbita en órbita.',
      controls: { touch: 'Toca en cualquier sitio para lanzarte', keyboard: 'Espacio o ↑ para lanzarte' },
      scoreLabel: 'puntos',
      choices: {
        easy: { hint: 'Órbitas más grandes, giro más lento' },
        normal: { hint: 'Los huecos crecen al subir' },
        hard: { hint: 'Órbitas justas, giro rápido' },
      },
    },
  },
};

export default meta;
