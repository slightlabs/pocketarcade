import { difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'dino-chomp',
  category: 'arcade',
  title: 'Dino Chomp',
  description: 'Run, jump, chomp and spin your dinosaur through forest, cliffs, fire and space to the trophy.',
  width: 480,
  height: 320,
  controls: {
    touch: 'Hold ◀ ▶ to run, Jump (hold for higher), Chomp to bite; Chomp in the air spins',
    keyboard: '← → run, Space or ↑ jumps, ↓ chomps (spins in the air)',
  },
  input: { pad: { move: true, action: 'Jump', action2: 'Chomp' } },
  variants: difficulty('5 lives, slower creatures', '3 lives', '2 lives, faster creatures'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect x="0" y="62" width="120" height="18" fill="#5b3a24" />
      <rect x="0" y="62" width="120" height="4" fill="#22c55e" />
      <rect x="6" y="48" width="12" height="4" fill="#4ade80" />
      <rect x="14" y="42" width="16" height="14" rx="5" fill="#4ade80" />
      <rect x="16" y="38" width="3" height="4" fill="#f59e0b" />
      <rect x="21" y="36" width="3" height="5" fill="#f59e0b" />
      <rect x="16" y="56" width="4" height="6" fill="#16a34a" />
      <rect x="24" y="56" width="4" height="6" fill="#16a34a" />
      <rect x="27" y="30" width="16" height="7" rx="2" fill="#4ade80" />
      <rect x="29" y="40" width="12" height="4" rx="1" fill="#4ade80" />
      <rect x="31" y="37" width="2" height="2" fill="#fff" />
      <rect x="35" y="37" width="2" height="2" fill="#fff" />
      <rect x="39" y="38" width="2" height="2" fill="#fff" />
      <rect x="32" y="31" width="3" height="3" fill="#fff" />
      <rect x="50" y="52" width="14" height="10" rx="4" fill="#2563eb" />
      <rect x="72" y="24" width="8" height="8" fill="#fbbf24" />
      <rect x="86" y="18" width="8" height="8" fill="#fbbf24" />
      <rect x="100" y="40" width="12" height="4" fill="#fbbf24" />
      <rect x="104" y="44" width="4" height="10" fill="#fbbf24" />
      <rect x="100" y="54" width="12" height="8" fill="#64748b" />
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      description: 'Corre, salta, muerde y gira con tu dinosaurio por el bosque, los acantilados, el fuego y el espacio hasta el trofeo.',
      controls: {
        touch: 'Mantén ◀ ▶ para correr, Saltar (mantén para saltar más), Morder para morder; en el aire, Morder gira',
        keyboard: '← → para correr, Espacio o ↑ saltan, ↓ muerde (gira en el aire)',
      },
      scoreLabel: 'puntos',
      padAction: 'Saltar',
      padAction2: 'Morder',
      choices: {
        easy: { hint: '5 vidas, criaturas más lentas' },
        normal: { hint: '3 vidas' },
        hard: { hint: '2 vidas, criaturas más rápidas' },
      },
    },
  },
};

export default meta;
