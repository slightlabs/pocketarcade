const en = {
  title: 'FIELD DAY',
  tagline: 'Fence the farm into fields, each the right size.',
  tips: {
    0: 'Each sign says how many squares its field needs. Drag a rectangle round the sign. A field 2 across and 3 down has 2 × 3 = 6 squares. Fill the whole farm!',
    3: 'A bigger farm. Corners and big numbers are a good place to start.',
    8: 'Think of your times tables: 12 could be 3 × 4, or 2 × 6, or 1 × 12.',
    21: 'The biggest farm of all!',
  } as Record<number, string>,
  drag: 'Drag a field round a sign',
  none: 'There’s no sign in that field',
  many: 'Only one sign in each field',
  size: (w: number, h: number, n: number) => `${w} × ${h} is ${w * h}. The sign says ${n}.`,
};
const es: typeof en = {
  title: 'FIELD DAY',
  tagline: 'Reparte la granja en campos del tamaño justo.',
  tips: {
    0: 'Cada cartel dice cuántos cuadros necesita su campo. Arrastra un rectángulo alrededor. Un campo de 2 de ancho y 3 de alto tiene 2 × 3 = 6 cuadros. ¡Llena toda la granja!',
    3: 'Una granja más grande. Empieza por las esquinas y los números grandes.',
    8: 'Piensa en las tablas: 12 puede ser 3 × 4, o 2 × 6, o 1 × 12.',
    21: '¡La granja más grande de todas!',
  },
  drag: 'Arrastra un campo con un cartel',
  none: 'En ese campo no hay cartel',
  many: 'Solo un cartel en cada campo',
  size: (w, h, n) => `${w} × ${h} son ${w * h}. El cartel dice ${n}.`,
};
// Chinese
const zh: typeof en = {
  title: '围田乐',
  tagline: '把农场围成一块块大小正好的田。',
  tips: {
    0: '牌子上写着这块田需要几格。围着牌子拖出一个长方形。横 2 竖 3 的田有 2 × 3 = 6 格。把整个农场填满！',
    3: '农场更大了。从角落和大数字开始比较容易。',
    8: '想想乘法表：12 可以是 3 × 4、2 × 6 或 1 × 12。',
    21: '最大的农场来了！',
  },
  drag: '围着牌子拖出一块田',
  none: '这块田里没有牌子',
  many: '每块田只能有一块牌子',
  size: (w, h, n) => `${w} × ${h} 是 ${w * h}，牌子上写的是 ${n}。`,
};

export const STRINGS = { en, es, zh };
