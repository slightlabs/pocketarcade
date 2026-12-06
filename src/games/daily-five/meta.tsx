import { svg, type GameMeta } from '../../registry/kit';

const meta: GameMeta = {
  id: 'daily-five',
  category: 'words',
  daily: true,
  title: 'Daily Five',
  description: 'Find the hidden five-letter word in six guesses. Every guess shows which letters are right.',
  width: 360,
  height: 600,
  controls: { touch: 'Tap the letters, then Enter', keyboard: 'Type a word, Enter or Space to guess, Backspace erases' },
  input: { track: true, noTap: true, letters: true },
  scoreLabel: 'points',
  preview: svg(
    <>
      {[0, 1, 2].map((r) =>
        [0, 1, 2, 3, 4].map((i) => {
          const fill = r === 2 ? '#0f9f8f' : (r === 0 && i === 1) || (r === 1 && (i === 0 || i === 3)) ? '#d4a017' : r === 1 && i === 2 ? '#0f9f8f' : '#1e2b4d';
          return <rect key={`${r}${i}`} x={22 + i * 16} y={10 + r * 21} width="13" height="17" rx="2" fill={fill} />;
        }),
      )}
    </>,
  ),
  load: () => import('./index'),
  l10n: {
    es: {
      description: 'Encuentra la palabra oculta de cinco letras en seis intentos. Cada intento muestra qué letras aciertas.',
      controls: { touch: 'Toca las letras y luego Enviar', keyboard: 'Escribe una palabra, Intro o Espacio para probar, Retroceso borra' },
      scoreLabel: 'puntos',
    },
  },
};

export default meta;
