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
// Chinese
const zh: typeof en = {
  title: '停车场突围',
  tagline: '挪开车流，把红色面包车开出去。',
  tips: {
    0: '沿车道拖动车辆，车不会转弯。为红色面包车清出通往右侧大门的路。连续移动同一辆车只算一步。',
    8: '卡住了？倒着想：什么挡住了面包车，又是什么挡住了它？',
  },
  moves: (n, par) => `步数：${n} · ${par} 步得 3★`,
  undo: '↶ 撤销',
  why: (n, par) => (n <= par ? `${n} 步驶出，已是最少。` : `${n} 步驶出。其实 ${par} 步就行。`),
};

export const STRINGS = { en, es, zh };
