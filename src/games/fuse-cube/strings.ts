const en = {
  status: (n: number) => `Highest tile: ${n}`,
  layer: (z: number) => `L${z}`,
};

const es: typeof en = {
  status: (n) => `Ficha más alta: ${n}`,
  layer: (z) => `C${z}`,
};

export const STRINGS = { en, es };
