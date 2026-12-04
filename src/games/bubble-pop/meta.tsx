import { difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'bubble-pop',
  category: 'arcade',
  title: 'Bubble Pop',
  description: 'Aim, bounce and match three bubbles to pop them. Drop whole clusters for big points.',
  width: 360,
  height: 620,
  controls: { touch: 'Drag to aim, let go to fire. Tap your bubble to swap', keyboard: '← → aim, Space fires, ↓ swaps' },
  input: { track: true, noTap: true },
  variants: difficulty('4 colours, slow ceiling', '5 colours', '6 colours, fast ceiling'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect x="0" y="0" width="120" height="84" fill="#141a3e" />
      <circle cx="20" cy="12" r="9" fill="#f87171" />
      <circle cx="38" cy="12" r="9" fill="#f87171" />
      <circle cx="56" cy="12" r="9" fill="#60a5fa" />
      <circle cx="74" cy="12" r="9" fill="#4ade80" />
      <circle cx="92" cy="12" r="9" fill="#fbbf24" />
      <circle cx="29" cy="28" r="9" fill="#60a5fa" />
      <circle cx="47" cy="28" r="9" fill="#fbbf24" />
      <circle cx="65" cy="28" r="9" fill="#4ade80" />
      <circle cx="83" cy="28" r="9" fill="#4ade80" />
      <path d="M60 74L72 46" stroke="#4ade80" strokeWidth="2" strokeDasharray="2 5" />
      <circle cx="60" cy="74" r="9" fill="#4ade80" />
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      description: 'Apunta, rebota y junta tres burbujas iguales para explotarlas. Suelta racimos enteros para ganar muchos puntos.',
      controls: { touch: 'Arrastra para apuntar y suelta para disparar. Toca tu burbuja para cambiarla', keyboard: '← → apuntan, Espacio dispara, ↓ cambia' },
      scoreLabel: 'puntos',
      choices: {
        easy: { hint: '4 colores, el techo baja despacio' },
        normal: { hint: '5 colores' },
        hard: { hint: '6 colores, el techo baja rápido' },
      },
    },
  },
};

export default meta;
