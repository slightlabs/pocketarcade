const en = {
  title: 'SUM BRIDGE',
  tagline: 'Mend the bridge with number planks.',
  tips: {
    0: 'Some planks are missing! Tap a number below, then tap a gap. Every row must be a true sum.',
    4: 'Now there are too many planks. Some won’t be needed.',
    6: 'Now the columns are sums too: read across and down.',
    14: 'Times tables!',
    17: 'Dividing as well: 20 ÷ 5 = 4, because 4 × 5 = 20.',
    22: 'Times tables across and down.',
    26: 'Big numbers, across and down.',
  } as Record<number, string>,
  say: 'Make every sum true',
  done: 'Done',
  full: 'Fill all the gaps first',
  no: (s: string) => `Check this one: ${s}`,
};
const es: typeof en = {
  title: 'SUM BRIDGE',
  tagline: 'Arregla el puente con tablones de números.',
  tips: {
    0: '¡Faltan tablones! Toca un número de abajo y después un hueco. Cada fila debe ser una cuenta correcta.',
    4: 'Ahora sobran tablones. Algunos no hacen falta.',
    6: 'Ahora las columnas también son cuentas: lee en las dos direcciones.',
    14: '¡Tablas de multiplicar!',
    17: 'También divisiones: 20 ÷ 5 = 4, porque 4 × 5 = 20.',
    22: 'Multiplicaciones en las dos direcciones.',
    26: 'Números grandes en las dos direcciones.',
  },
  say: 'Que todas las cuentas sean correctas',
  done: 'Listo',
  full: 'Primero llena los huecos',
  no: (s) => `Revisa esta: ${s}`,
};
// Chinese
const zh: typeof en = {
  title: '算式桥',
  tagline: '用数字木板修好桥。',
  tips: {
    0: '有些木板不见了！点下面的数字，再点空位。每一行都必须是正确的算式。',
    4: '现在木板多出来了，有些用不上。',
    6: '现在每一列也是算式：横着竖着都要读。',
    14: '乘法来了！',
    17: '还有除法：20 ÷ 5 = 4，因为 4 × 5 = 20。',
    22: '横竖都有乘法。',
    26: '大数字，横竖都要对。',
  },
  say: '让每个算式都成立',
  done: '完成',
  full: '先把空位填满',
  no: (s) => `检查这个：${s}`,
};

export const STRINGS = { en, es, zh };
