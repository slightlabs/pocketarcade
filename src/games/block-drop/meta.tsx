import { C, difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'block-drop',
  category: 'arcade',
  title: 'Block Drop',
  description: 'The classic falling-block game. Stack tetrominoes, clear lines and survive the ever-faster drop.',
  width: 480,
  height: 640,
  controls: {
    touch: 'Swipe to move, swipe up to rotate, tap to hard drop · tap HOLD to stash a piece',
    keyboard: '← → move, ↑ rotate, ↓ soft drop, Space hard drop, Q hold, E rotate back',
  },
  input: { swipe: true, dpad: true, track: true, noTap: true },
  variants: difficulty('Slower fall, more time to think', 'The classic pace', 'Pieces fall faster'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect x="14" y="8" width="92" height="64" rx="5" fill="#081129" />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((r) =>
        [0, 1, 2, 3, 4, 5, 6, 7, 8].map((c) => (
          <rect key={`${r}-${c}`} x={17 + c * 10} y={11 + r * 8} width="8" height="6" rx="1" fill={(r + c) % 2 ? '#0e1a3a' : '#101d40'} />
        )),
      )}
      <rect x="27" y="27" width="10" height="6" rx="1" fill="#22d3ee" />
      <rect x="37" y="27" width="10" height="6" rx="1" fill="#22d3ee" />
      <rect x="47" y="27" width="10" height="6" rx="1" fill="#22d3ee" />
      <rect x="37" y="19" width="10" height="6" rx="1" fill="#22d3ee" />
      <rect x="67" y="43" width="10" height="6" rx="1" fill="#fbbf24" />
      <rect x="77" y="43" width="10" height="6" rx="1" fill="#fbbf24" />
      <rect x="77" y="35" width="10" height="6" rx="1" fill="#a78bfa" opacity="0.45" />
      <rect x="87" y="51" width="10" height="6" rx="1" fill="#4ade80" opacity="0.45" />
      <rect x="92" y="8" width="16" height="30" rx="4" fill={C.panel} />
      <rect x="96" y="14" width="8" height="5" rx="1" fill="#f87171" />
      <rect x="104" y="14" width="8" height="5" rx="1" fill="#f87171" />
      <rect x="96" y="21" width="8" height="5" rx="1" fill="#f87171" />
      <rect x="104" y="21" width="8" height="5" rx="1" fill="#f87171" />
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      description: 'El clásico juego de piezas que caen. Apila tetróminos, limpia líneas y sobrevive a la caída cada vez más rápida.',
      controls: {
        touch: 'Desliza para moverte, hacia arriba para girar, toca para soltar · toca RESERVA para guardar una pieza',
        keyboard: '← → mover, ↑ girar, ↓ caída suave, Espacio suelta, Q reserva, E gira al revés',
      },
      scoreLabel: 'puntos',
      choices: {
        easy: { hint: 'Caída más lenta, más tiempo para pensar' },
        normal: { hint: 'El ritmo clásico' },
        hard: { hint: 'Las piezas caen más rápido' },
      },
    },
  },
};

export default meta;
