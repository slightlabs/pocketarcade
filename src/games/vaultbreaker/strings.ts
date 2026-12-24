const en = {
  title: 'VAULTBREAKER',
  tagline: 'Crack the code. Every guess should teach you something.',
  tips: {
    0: 'Fill the code and press Try. A gold dot means a symbol in the right place; a hollow ring means a right symbol in the wrong place. The dots are in no special order.',
    4: 'The dial shows how many codes still fit your clues. A good guess cuts it right down.',
    9: 'Four symbols now. Each symbol is used at most once.',
    18: 'Careful: the same symbol may now appear more than once.',
    23: 'Five symbols, with repeats.',
  } as Record<number, string>,
  fits: (n: number) => (n === 1 ? '1 code fits' : `${n} codes fit`),
  guess: (n: number, par: number) => `Guess ${n} · 3★ in ${par}`,
  tryIt: 'Try',
  once: 'Each symbol once only',
  why: (left: number) => (left <= 1 ? 'Every clue pointed to it by the end.' : `Lucky: ${left} codes still fitted before that guess.`),
  lost: 'The vault stayed shut. The code is shown above.',
};
const es: typeof en = {
  title: 'VAULTBREAKER',
  tagline: 'Descifra el código. Cada intento debe enseñarte algo.',
  tips: {
    0: 'Llena el código y pulsa Probar. Un punto dorado es un símbolo en su sitio; un aro, un símbolo correcto fuera de sitio. Los puntos no siguen ningún orden.',
    4: 'El dial muestra cuántos códigos encajan aún con tus pistas. Un buen intento lo reduce mucho.',
    9: 'Ahora son cuatro símbolos. Cada uno se usa como mucho una vez.',
    18: 'Cuidado: ahora un símbolo puede aparecer más de una vez.',
    23: 'Cinco símbolos, con repeticiones.',
  },
  fits: (n) => (n === 1 ? 'Encaja 1 código' : `Encajan ${n} códigos`),
  guess: (n, par) => `Intento ${n} · 3★ en ${par}`,
  tryIt: 'Probar',
  once: 'Cada símbolo una sola vez',
  why: (left) => (left <= 1 ? 'Al final todas las pistas apuntaban a él.' : `Suerte: antes de ese intento aún encajaban ${left} códigos.`),
  lost: 'La caja sigue cerrada. El código está arriba.',
};
// Chinese
const zh: typeof en = {
  title: '保险库密码',
  tagline: '破解密码。每次猜测都该有收获。',
  tips: {
    0: '填好密码，点“试一试”。金点表示符号和位置都对；空心圈表示符号对但位置不对。点的顺序没有含义。',
    4: '转盘显示还有多少密码符合线索。好的猜测能大幅减少它。',
    9: '现在是四个符号，每个最多用一次。',
    18: '小心：同一个符号现在可能出现多次。',
    23: '五个符号，可以重复。',
  },
  fits: (n) => `${n} 个密码符合`,
  guess: (n, par) => `第 ${n} 次 · ${par} 次得 3★`,
  tryIt: '试一试',
  once: '每个符号只能用一次',
  why: (left) => (left <= 1 ? '到最后，所有线索都指向它。' : `运气不错：猜之前还有 ${left} 个密码符合。`),
  lost: '保险库没打开。密码显示在上面。',
};

export const STRINGS = { en, es, zh };
