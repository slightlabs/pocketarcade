const en = {
  loading: 'Loading words…',
  status: (done: number, of: number, time: string) => `Placed ${done}/${of} · ${time}`,
  hint: 'Tap a space in the grid, then a word that fits',
  pickWord: (n: number) => `Choose a ${n}-letter word`,
  pickSlot: (n: number) => `Now tap a ${n}-letter space`,
  errors: { length: 'That word is the wrong length', clash: 'It doesn’t fit the crossing letters', locked: 'That word is given' },
  solved: 'Solved!',
  share: (time: string, words: number) => `Word Fit: ${words} words fitted in ${time}`,
};

const es: typeof en = {
  loading: 'Cargando palabras…',
  status: (done, of, time) => `Colocadas ${done}/${of} · ${time}`,
  hint: 'Toca un hueco de la cuadrícula y luego una palabra',
  pickWord: (n) => `Elige una palabra de ${n} letras`,
  pickSlot: (n) => `Ahora toca un hueco de ${n} letras`,
  errors: { length: 'Esa palabra no tiene el largo justo', clash: 'No encaja con las letras que cruzan', locked: 'Esa palabra ya viene dada' },
  solved: '¡Resuelto!',
  share: (time, words) => `Word Fit: ${words} palabras encajadas en ${time}`,
};

// Chinese
const zh: typeof en = {
  loading: '正在加载单词…',
  status: (done, of, time) => `已放 ${done}/${of} · ${time}`,
  hint: '点网格里的空位，再点合适的单词',
  pickWord: (n) => `选一个 ${n} 个字母的单词`,
  pickSlot: (n) => `现在点一个 ${n} 格的空位`,
  errors: { length: '单词长度不对', clash: '与交叉的字母不符', locked: '这个单词是给定的' },
  solved: '解开了！',
  share: (time, words) => `填词拼图：${time} 填完 ${words} 个单词`,
};

export const STRINGS = { en, es, zh };
