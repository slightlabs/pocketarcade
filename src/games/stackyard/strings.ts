const en = {
  title: 'STACKYARD',
  tagline: 'Load the ship in order, with few lifts.',
  tips: {
    0: 'The ship takes containers in number order, whenever the next one is on top of a stack. Tap a stack to lift its top container, then tap where to put it. Use as few lifts as you can.',
    4: 'Four stacks, and higher. Don’t bury what the ship wants soon.',
    12: 'Five stacks.',
    22: 'Six stacks.',
  } as Record<number, string>,
  lifts: (n: number, par: number) => `Lifts: ${n} · 3★ in ${par}`,
  next: (n: number) => `Next: ${n}`,
  full: 'That stack is full',
  stuck: 'Nowhere left to move: undo',
  undo: '↶ Undo',
  why: (n: number, par: number) => (n <= par ? `${n} lifts: that can’t be beaten.` : `${n} lifts. It can be done in ${par}.`),
};
const es: typeof en = {
  title: 'STACKYARD',
  tagline: 'Carga el barco en orden con pocos movimientos.',
  tips: {
    0: 'El barco carga los contenedores por orden de número, cuando el siguiente está encima de una pila. Toca una pila para levantar el de arriba y luego toca dónde dejarlo. Usa pocos movimientos.',
    4: 'Cuatro pilas y más altas. No entierres lo que el barco quiere pronto.',
    12: 'Cinco pilas.',
    22: 'Seis pilas.',
  },
  lifts: (n, par) => `Movimientos: ${n} · 3★ en ${par}`,
  next: (n) => `Siguiente: ${n}`,
  full: 'Esa pila está llena',
  stuck: 'No hay sitio: deshaz',
  undo: '↶ Deshacer',
  why: (n, par) => (n <= par ? `${n} movimientos: no se puede mejorar.` : `${n} movimientos. Se puede en ${par}.`),
};
// Chinese
const zh: typeof en = {
  title: '集装箱堆场',
  tagline: '按顺序装船，吊运越少越好。',
  tips: {
    0: '货轮按数字顺序取集装箱，只要下一个在某堆的最上面就会取走。点一堆吊起最上面的箱子，再点放下的位置。吊运次数越少越好。',
    4: '四堆，而且更高。别把马上要用的压在下面。',
    12: '五堆。',
    22: '六堆。',
  },
  lifts: (n, par) => `吊运：${n} · ${par} 次得 3★`,
  next: (n) => `下一个：${n}`,
  full: '那一堆满了',
  stuck: '无处可放：请撤销',
  undo: '↶ 撤销',
  why: (n, par) => (n <= par ? `${n} 次吊运：不可能更少了。` : `${n} 次吊运。其实 ${par} 次就行。`),
};

export const STRINGS = { en, es, zh };
