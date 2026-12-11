const en = {
  title: 'UNBROKEN',
  tagline: 'The whole figure, in one stroke.',
  tips: {
    0: 'Draw over every line once without lifting your finger. Choose where to start, then drag or tap from dot to dot. Going back counts as a lift, so think first. Dots where an odd number of lines meet are special.',
    8: 'Lines with an arrow can only be drawn that way.',
    15: 'A double line must be drawn twice, in either direction.',
  } as Record<number, string>,
  start: 'Pick a dot to start from',
  lines: (n: number) => `Lines left: ${n}`,
  lifts: (n: number) => `Lifts: ${n}`,
  stuck: 'Stuck! Step back',
  undo: '↶ Step back',
  why: (n: number) => (n === 0 ? 'One perfect stroke.' : n === 1 ? 'Done, with 1 lift.' : `Done, with ${n} lifts.`),
};
const es: typeof en = {
  title: 'UNBROKEN',
  tagline: 'Toda la figura de un solo trazo.',
  tips: {
    0: 'Repasa cada línea una vez sin levantar el dedo. Elige dónde empezar y arrastra o toca de punto en punto. Volver atrás cuenta, así que piensa antes. Fíjate en los puntos donde se juntan líneas impares.',
    8: 'Las líneas con flecha solo se trazan en ese sentido.',
    15: 'Una línea doble se traza dos veces, en cualquier sentido.',
  },
  start: 'Elige un punto para empezar',
  lines: (n) => `Líneas: ${n}`,
  lifts: (n) => `Levantadas: ${n}`,
  stuck: '¡Sin salida! Vuelve atrás',
  undo: '↶ Volver atrás',
  why: (n) => (n === 0 ? 'Un trazo perfecto.' : n === 1 ? 'Hecho, levantando 1 vez.' : `Hecho, levantando ${n} veces.`),
};
export const STRINGS = { en, es };
