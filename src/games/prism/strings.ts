const en = {
  title: 'Prism',
  complete: (day: string) => `Daily ${day} complete`,
  status: (day: string, n: number, moves: number, par: number) => `Daily ${day} · Puzzle ${n}/5 · Moves ${moves} · Par ${par}`,
  solved: 'Solved!',
  points: (p: number) => `+${p} points`,
};

const es: typeof en = {
  title: 'Prism',
  complete: (day) => `Diaria del ${day} completada`,
  status: (day, n, moves, par) => `Diaria ${day} · Puzle ${n}/5 · ${moves} mov. · Par ${par}`,
  solved: '¡Resuelto!',
  points: (p) => `+${p} puntos`,
};

// Chinese
const zh: typeof en = {
  title: '棱镜',
  complete: (day) => `每日 ${day} 完成`,
  status: (day, n, moves, par) => `每日 ${day} · 谜题 ${n}/5 · 步数 ${moves} · 标准 ${par}`,
  solved: '解开了！',
  points: (p) => `+${p} 分`,
};

export const STRINGS = { en, es, zh };
