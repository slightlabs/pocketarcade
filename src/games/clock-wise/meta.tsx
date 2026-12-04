import { C, difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'clock-wise',
  category: 'brain',
  title: 'Clock Wise',
  description: 'Learn to tell the time: read the clock, pick the time, and see how each hand gives it away.',
  width: 400,
  height: 640,
  controls: { touch: 'Tap one of the four times', keyboard: '1–4 answer · arrows and Space also work' },
  input: { track: true, noTap: true },
  variants: difficulty('O’clock, half past, then quarters', 'Quarters and five minutes; later, time after', 'Any minute, and time after'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <circle cx="42" cy="40" r="28" fill="#f1f5f9" stroke={C.cyan} strokeWidth="3" />
      {[0, 1, 2, 3].map((k) => (
        <circle key={k} cx={42 + Math.sin((k * Math.PI) / 2) * 22} cy={40 - Math.cos((k * Math.PI) / 2) * 22} r="1.8" fill="#334155" />
      ))}
      <path d="M42 40L33 31" stroke="#0f172a" strokeWidth="4" strokeLinecap="round" />
      <path d="M42 40L42 18" stroke="#0d9488" strokeWidth="2.5" strokeLinecap="round" />
      <rect x="80" y="18" width="30" height="14" rx="3" fill={C.panel} />
      <rect x="80" y="36" width="30" height="14" rx="3" fill="#14532d" stroke="#4ade80" />
      <rect x="80" y="54" width="30" height="14" rx="3" fill={C.panel} />
      <text x="95" y="46" textAnchor="middle" fontSize="8" fontWeight="800" fill={C.text} fontFamily="monospace">10:00</text>
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      description: 'Aprende a leer la hora: mira el reloj, elige la hora y descubre qué te dice cada aguja.',
      controls: { touch: 'Toca una de las cuatro horas', keyboard: '1–4 responden · también flechas y Espacio' },
      scoreLabel: 'puntos',
      choices: {
        easy: { hint: 'En punto, y media, y luego los cuartos' },
        normal: { hint: 'Cuartos y de cinco en cinco; luego, la hora después' },
        hard: { hint: 'Cualquier minuto, y la hora después' },
      },
    },
  },
};

export default meta;
