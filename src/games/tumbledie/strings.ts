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
// Chinese
const zh: typeof en = {
  title: '滚骰子',
  tagline: '让正确的点数停在每个目标上。',
  tips: {
    0: '滚动骰子，让它停在目标上时朝上的点数与目标一致。窄边显示各侧的点数。向右滚，左侧就会翻上来。相对两面之和为 7。',
    6: '现在有两个目标，顺序随意。落对一次后目标就算完成。',
    10: '带锁的格子只有在朝上点数正好时才能进入。',
    16: '三个目标。',
  },
  rolls: (n, par) => `滚动：${n} · ${par} 次得 3★`,
  undo: '↶ 撤销',
  why: (n, par) => (n <= par ? `${n} 次滚动：不可能更少了。` : `${n} 次滚动。其实 ${par} 次就行。`),
};

export const STRINGS = { en, es, zh };
