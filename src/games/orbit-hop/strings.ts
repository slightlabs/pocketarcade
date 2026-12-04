const en = {
  status: (n: number) => `Planets ${n}`,
  launch: 'Tap or press Space to launch',
};

const es: typeof en = {
  status: (n) => `Planetas ${n}`,
  launch: 'Toca o pulsa Espacio para lanzar',
};

export const STRINGS = { en, es };
