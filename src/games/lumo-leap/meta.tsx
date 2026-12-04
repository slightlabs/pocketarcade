import { C, difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'lumo-leap',
  category: 'arcade',
  title: 'Lumo Leap',
  description: 'Run, jump and stomp through five worlds to light the beacon.',
  width: 480,
  height: 320,
  controls: { touch: 'Hold ◀ ▶ to run, tap Jump (hold for higher)', keyboard: '← → run, Space or ↑ jumps (hold for higher)' },
  input: { pad: { move: true, action: 'Jump' } },
  variants: difficulty('5 lives, slower enemies', '3 lives', '2 lives, faster enemies'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect x="0" y="62" width="120" height="18" fill="#1c2a4a" />
      <rect x="0" y="62" width="120" height="5" fill={C.teal} />
      <rect x="44" y="40" width="24" height="8" fill="#3c4a70" />
      <rect x="76" y="34" width="10" height="10" fill={C.amber} />
      <rect x="22" y="48" width="12" height="14" rx="4" fill={C.cyan} />
      <rect x="27" y="51" width="5" height="5" fill="#fff" />
      <rect x="27" y="42" width="2" height="6" fill={C.cyan} />
      <rect x="26" y="40" width="4" height="4" fill="#fde047" />
      <rect x="96" y="54" width="12" height="8" rx="3" fill="#f97316" />
      <rect x="56" y="26" width="4" height="4" fill={C.amber} />
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      description: 'Corre, salta y aplasta enemigos por cinco mundos hasta encender el faro.',
      controls: { touch: 'Mantén ◀ ▶ para correr, toca Saltar (mantén para saltar más)', keyboard: '← → para correr, Espacio o ↑ saltan (mantén para saltar más)' },
      scoreLabel: 'puntos',
      padAction: 'Saltar',
      choices: {
        easy: { hint: '5 vidas, enemigos más lentos' },
        normal: { hint: '3 vidas' },
        hard: { hint: '2 vidas, enemigos más rápidos' },
      },
    },
  },
};

export default meta;
