import { C, difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'pattern-sense',
  category: 'brain',
  title: 'Pattern Sense',
  description: 'IQ-style puzzles: find the next number or the missing piece. Learn the rule after each answer.',
  width: 400,
  height: 640,
  controls: { touch: 'Tap one of the four answers', keyboard: '1–4 answer · arrows and Space also work' },
  input: { track: true, noTap: true },
  variants: difficulty('Starts with simple steps', 'Starts at level 2', 'Starts at level 4: primes, woven sequences'),
  scoreLabel: 'points',
  preview: svg(
    <>
      {[0, 1, 2].map((r) =>
        [0, 1, 2].map((c) => (
          <rect key={`${r}${c}`} x={33 + c * 19} y={8 + r * 22} width="17" height="20" rx="3" fill={r === 2 && c === 2 ? '#101c3a' : C.panel} stroke={r === 2 && c === 2 ? C.amber : 'none'} strokeDasharray="2 2" />
        )),
      )}
      <circle cx="41.5" cy="18" r="5" fill={C.cyan} />
      <path d="M60.5 13l5 9h-10z" fill={C.amber} />
      <rect x="75" y="14" width="8" height="8" fill="#a78bfa" />
      <path d="M41.5 35l5 9h-10z" fill="none" stroke={C.amber} strokeWidth="1.5" />
      <rect x="56.5" y="36" width="8" height="8" fill="none" stroke="#a78bfa" strokeWidth="1.5" />
      <circle cx="79" cy="40" r="5" fill="none" stroke={C.cyan} strokeWidth="1.5" />
      <rect x="37.5" y="58" width="8" height="8" fill={C.panel} stroke="#a78bfa" strokeWidth="1.5" strokeDasharray="1.5 1.5" />
      <circle cx="60.5" cy="62" r="5" fill={C.panel} stroke={C.cyan} strokeWidth="1.5" strokeDasharray="1.5 1.5" />
      <text x="79" y="66" textAnchor="middle" fontSize="11" fontWeight="800" fill={C.amber} fontFamily="monospace">?</text>
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      description: 'Retos de lógica: encuentra el número que sigue o la pieza que falta. Aprende la regla tras cada respuesta.',
      controls: { touch: 'Toca una de las cuatro respuestas', keyboard: '1–4 responden · también flechas y Espacio' },
      scoreLabel: 'puntos',
      choices: {
        easy: { hint: 'Empieza con pasos sencillos' },
        normal: { hint: 'Empieza en el nivel 2' },
        hard: { hint: 'Empieza en el nivel 4: primos, series entrelazadas' },
      },
    },
  },
};

export default meta;
