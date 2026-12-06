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

export const STRINGS = { en, es };
