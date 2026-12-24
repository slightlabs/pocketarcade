const en = {
  status: (m: number, max: number, hints: number) => `Mistakes ${m}/${max}${hints ? ` · Hints ${hints}` : ''}`,
  mistakes: (m: number, max: number) => `Mistakes ${m}/${max}`,
  undo: 'Undo',
  erase: 'Erase',
  notes: 'Notes',
  notesOn: 'Notes on',
  hint: 'Hint',
  solved: (t: string) => `Solved in ${t}!`,
  three: 'Three mistakes',
};

const es: typeof en = {
  status: (m, max, hints) => `Errores ${m}/${max}${hints ? ` · Pistas ${hints}` : ''}`,
  mistakes: (m, max) => `Errores ${m}/${max}`,
  undo: 'Deshacer',
  erase: 'Borrar',
  notes: 'Notas',
  notesOn: 'Notas ✓',
  hint: 'Pista',
  solved: (t) => `¡Resuelto en ${t}!`,
  three: 'Tres errores',
};

// Chinese
const zh: typeof en = {
  status: (m, max, hints) => `错误 ${m}/${max}${hints ? ` · 提示 ${hints}` : ''}`,
  mistakes: (m, max) => `错误 ${m}/${max}`,
  undo: '撤销',
  erase: '擦除',
  notes: '笔记',
  notesOn: '笔记 开',
  hint: '提示',
  solved: (t) => `用时 ${t} 解开！`,
  three: '错了三次',
};

export const STRINGS = { en, es, zh };
