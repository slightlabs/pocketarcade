const en = {
  title: 'GRIDLOCK',
  tagline: 'Slide the traffic aside and drive the red van out.',
  tips: {
    0: 'Drag a car along its lane. Cars never turn. Clear a path for the red van to the gate on the right. Moving the same car twice in a row counts once.',
    8: 'Stuck? Work backwards: what blocks the van, and what blocks that?',
  } as Record<number, string>,
  moves: (n: number, par: number) => `Moves: ${n} · 3★ in ${par}`,
  undo: '↶ Undo',
  why: (n: number, par: number) => (n <= par ? `Out in ${n} moves, the fewest possible.` : `Out in ${n} moves. It can be done in ${par}.`),
};
const es: typeof en = {
  title: 'GRIDLOCK',
  tagline: 'Aparta el tráfico y saca la furgoneta roja.',
  tips: {
    0: 'Arrastra un coche por su carril. Los coches no giran. Abre paso a la furgoneta roja hasta la salida de la derecha. Mover el mismo coche dos veces seguidas cuenta una.',
    8: '¿Atascado? Piensa hacia atrás: ¿qué bloquea la furgoneta y qué bloquea a eso?',
  },
  moves: (n, par) => `Movimientos: ${n} · 3★ con ${par}`,
  undo: '↶ Deshacer',
  why: (n, par) => (n <= par ? `Fuera en ${n} movimientos, lo mínimo posible.` : `Fuera en ${n} movimientos. Se puede en ${par}.`),
};
export const STRINGS = { en, es };
