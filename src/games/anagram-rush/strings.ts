const en = {
  loading: 'Loading words…',
  status: (round: number, found: number, of: number) => `Round ${round} · ${found} of ${of} words`,
  roundLabel: (n: number) => `Round ${n}`,
  goal: 'Find a 6-letter word to go on',
  unlockedShort: '✓ Next round unlocked',
  column: (len: number, got: number, of: number) => `${len} · ${got}/${of}`,
  shuffle: '⟳ Mix',
  enter: 'Enter',
  next: (bonus: number) => `Next round ▶ +${bonus}`,
  tip: 'Tap letters to spell a word, then Enter',
  errors: { short: 'Three letters or more', unknown: 'Not in the word list', again: 'Already found' },
  unlocked: 'Six letters! Next round unlocked',
  bonus: (n: number) => `Time bonus +${n}`,
  round: (n: number) => `Round ${n}`,
  missed: (w: string) => `Time! The word was ${w}`,
  share: (score: number, round: number) => `Anagram Rush: ${score} points, reached round ${round}`,
};

const es: typeof en = {
  loading: 'Cargando palabras…',
  status: (round, found, of) => `Ronda ${round} · ${found} de ${of} palabras`,
  roundLabel: (n) => `Ronda ${n}`,
  goal: 'Forma una de 6 letras para seguir',
  unlockedShort: '✓ Siguiente ronda abierta',
  column: (len, got, of) => `${len} · ${got}/${of}`,
  shuffle: '⟳ Mezclar',
  enter: 'Enviar',
  next: (bonus) => `Siguiente ▶ +${bonus}`,
  tip: 'Toca letras para formar una palabra y luego Enviar',
  errors: { short: 'Tres letras o más', unknown: 'No está en la lista (en inglés)', again: 'Ya la tienes' },
  unlocked: '¡Seis letras! Siguiente ronda abierta',
  bonus: (n) => `Bonus de tiempo +${n}`,
  round: (n) => `Ronda ${n}`,
  missed: (w) => `¡Tiempo! La palabra era ${w}`,
  share: (score, round) => `Anagram Rush: ${score} puntos, llegué a la ronda ${round}`,
};

export const STRINGS = { en, es };
