const en = {
  par: (n: number) => `Par ${n}`,
  title: 'Drift Garden',
  status: (n: number, of: number, swipes: number, par: number) => `Garden ${n}/${of} · ${swipes} swipes · par ${par}`,
  garden: (n: number, of: number) => `Garden ${n}/${of}`,
  swipes: (n: number) => `Swipes ${n}`,
  bloom: 'In full bloom!',
  planted: 'Garden planted',
  result: (swipes: number, par: number, points: number) => `${swipes} swipes · par ${par} · +${points}`,
  next: 'Next garden…',
  undo: '↶ Undo',
  restart: '⟲ Restart garden',
  intro: 'Every seed slides. Each stops in its own pot.',
  progress: (marks: string, points: number) => `${marks}   ·   ${points} points`,
};

const es: typeof en = {
  par: (n) => `Par ${n}`,
  title: 'Drift Garden',
  status: (n, of, swipes, par) => `Jardín ${n}/${of} · ${swipes} mov. · par ${par}`,
  garden: (n, of) => `Jardín ${n}/${of}`,
  swipes: (n) => `Mov. ${n}`,
  bloom: '¡En plena flor!',
  planted: 'Jardín plantado',
  result: (swipes, par, points) => `${swipes} mov. · par ${par} · +${points}`,
  next: 'Siguiente jardín…',
  undo: '↶ Deshacer',
  restart: '⟲ Reiniciar jardín',
  intro: 'Todo se desliza. Cada semilla para en su maceta.',
  progress: (marks, points) => `${marks}   ·   ${points} puntos`,
};

// Chinese
const zh: typeof en = {
  par: (n) => `标准 ${n}`,
  title: '漂流花园',
  status: (n, of, swipes, par) => `花园 ${n}/${of} · 滑动 ${swipes} · 标准 ${par}`,
  garden: (n, of) => `花园 ${n}/${of}`,
  swipes: (n) => `滑动 ${n}`,
  bloom: '繁花盛开！',
  planted: '花园种好了',
  result: (swipes, par, points) => `滑动 ${swipes} 次 · 标准 ${par} · +${points}`,
  next: '下一座花园…',
  undo: '↶ 撤销',
  restart: '⟲ 重来',
  intro: '所有种子一起滑动，每颗停在自己的花盆里。',
  progress: (marks, points) => `${marks}   ·   ${points} 分`,
};

export const STRINGS = { en, es, zh };
