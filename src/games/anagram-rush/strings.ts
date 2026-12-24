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

// Chinese
const zh: typeof en = {
  loading: '正在加载单词…',
  status: (round, found, of) => `第 ${round} 轮 · ${found}/${of} 个单词`,
  roundLabel: (n) => `第 ${n} 轮`,
  goal: '找到一个 6 字母单词即可晋级',
  unlockedShort: '✓ 已解锁下一轮',
  column: (len, got, of) => `${len} · ${got}/${of}`,
  shuffle: '⟳ 打乱',
  enter: '确定',
  next: (bonus) => `下一轮 ▶ +${bonus}`,
  tip: '点字母拼单词，再点“确定”',
  errors: { short: '至少三个字母', unknown: '词表里没有', again: '已经找到了' },
  unlocked: '六个字母！下一轮已解锁',
  bonus: (n) => `时间奖励 +${n}`,
  round: (n) => `第 ${n} 轮`,
  missed: (w) => `时间到！单词是 ${w}`,
  share: (score, round) => `拼词冲刺：${score} 分，打到第 ${round} 轮`,
};

export const STRINGS = { en, es, zh };
