const en = {
  title: 'TUMBLEDIE',
  tagline: 'Roll the right number onto each goal.',
  tips: {
    0: 'Roll the die so that the number on the goal is face up when it lands there. The narrow edges show what is on each side. Roll right, and the left side comes up. Opposite sides add to 7.',
    6: 'Two goals now, in any order. A goal stays done once you have landed on it.',
    10: 'A square with a padlock only lets the die in if that number will be on top.',
    16: 'Three goals.',
  } as Record<number, string>,
  rolls: (n: number, par: number) => `Rolls: ${n} · 3★ in ${par}`,
  undo: '↶ Undo',
  why: (n: number, par: number) => (n <= par ? `${n} rolls: that can’t be beaten.` : `${n} rolls. It can be done in ${par}.`),
};
const es: typeof en = {
  title: 'TUMBLEDIE',
  tagline: 'Pon el número correcto en cada meta.',
  tips: {
    0: 'Haz rodar el dado para que el número de la meta quede arriba al caer en ella. Los bordes muestran cada lado. Si rueda a la derecha, sube el lado izquierdo. Los lados opuestos suman 7.',
    6: 'Ahora dos metas, en cualquier orden. Una meta queda hecha en cuanto caes bien en ella.',
    10: 'Una casilla con candado solo deja entrar si ese número va a quedar arriba.',
    16: 'Tres metas.',
  },
  rolls: (n, par) => `Giros: ${n} · 3★ en ${par}`,
  undo: '↶ Deshacer',
  why: (n, par) => (n <= par ? `${n} giros: no se puede mejorar.` : `${n} giros. Se puede en ${par}.`),
};
export const STRINGS = { en, es };
