import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'drift-garden',
  category: 'puzzle',
  daily: true,
  title: 'Drift Garden',
  description: 'Daily sliding puzzle: every swipe moves every seed. Plant each one in its pot.',
  width: 360,
  height: 500,
  controls: { touch: 'Swipe or use the arrow pad · Undo and Restart below the garden', keyboard: 'Arrow keys or WASD · 0 or Backspace to undo' },
  input: { swipe: true, dpad: true, track: true, noTap: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      <rect x="14" y="4" width="92" height="72" rx="8" fill="#0f2a1b" />
      {[0, 1, 2, 3].map((c) =>
        [0, 1, 2].map((r) => (
          <rect key={`${c}${r}`} x={17 + c * 22} y={7 + r * 22} width="20" height="20" rx="4" fill={(c + r) % 2 ? '#173a26' : '#1a422b'} />
        )),
      )}
      <ellipse cx="49" cy="40" rx="7" ry="6" fill="#64748b" />
      <path d="M66 31h14l-2 12h-10z" fill="#9a4a2c" />
      <circle cx="73" cy="37" r="3" fill="none" stroke="#fb7185" strokeWidth="1.5" />
      <circle cx="27" cy="17" r="5" fill="#fb7185" />
      <path d="M27 61l5 8h-10z" fill="#60a5fa" />
      <path d="M34 17h22" stroke="#fb7185" strokeWidth="1.5" strokeDasharray="2 3" opacity="0.7" />
      <circle cx="95" cy="62" r="3" fill="#fbbf24" />
      <circle cx="99" cy="58" r="3" fill="#fbbf24" />
      <circle cx="91" cy="58" r="3" fill="#fbbf24" />
      <circle cx="95" cy="57" r="2" fill="#fef3c7" />
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      description: 'Puzle deslizante diario: cada gesto mueve todas las semillas. Planta cada una en su maceta.',
      controls: { touch: 'Desliza o usa las flechas · Deshacer y Reiniciar bajo el jardín', keyboard: 'Flechas o WASD · 0 o Retroceso para deshacer' },
      scoreLabel: 'puntos',
    },
  },
};

export default meta;
