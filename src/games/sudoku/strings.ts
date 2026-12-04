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

export const STRINGS = { en, es };
