const en = {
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

export const STRINGS = { en, es };
