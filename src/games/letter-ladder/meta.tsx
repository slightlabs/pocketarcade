import { difficulty, svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'letter-ladder',
  category: 'words',
  daily: true,
  title: 'Letter Ladder',
  description: 'Turn one word into another, changing one letter at a time. Every step must be a real word.',
  width: 360,
  height: 600,
  controls: { touch: 'Tap letters, then Enter; tap a rung to go back to it', keyboard: 'Type a word, Enter adds it, 0 goes back a rung, 1 for a hint' },
  input: { track: true, noTap: true, letters: true },
  variants: difficulty('Pars 2 to 4', 'Pars 3 to 5', 'Pars 4 to 6'),
  scoreLabel: 'points',
  preview: svg(
    <>
      <path d="M34 6V76M86 6V76" stroke="#26375f" strokeWidth="3" />
      {['COLD', 'CORD', 'WORD', 'WARM'].map((w, r) => (
        <g key={w}>
          {[...w].map((c, i) => (
            <g key={i}>
              <rect x={40 + i * 11} y={6 + r * 18} width="9" height="14" rx="2" fill={r === 0 ? '#1f3f7a' : r === 3 ? '#5b3d0b' : '#1a2a52'} />
              <text x={44.5 + i * 11} y={16.5 + r * 18} fontSize="9" fontWeight="800" fill={r === 3 ? '#fde68a' : '#e6edf7'} textAnchor="middle" fontFamily="sans-serif">
                {c}
              </text>
            </g>
          ))}
        </g>
      ))}
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      description: 'Convierte una palabra en otra cambiando una letra cada vez. Cada paso debe ser una palabra real (en inglés).',
      controls: { touch: 'Toca letras y luego Enviar; toca un peldaño para volver a él', keyboard: 'Escribe una palabra, Intro la añade, 0 baja un peldaño, 1 da una pista' },
      scoreLabel: 'puntos',
      choices: { easy: { hint: 'Par de 2 a 4' }, normal: { hint: 'Par de 3 a 5' }, hard: { hint: 'Par de 4 a 6' } },
    },
  },
};

export default meta;
