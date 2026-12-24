const en = {
  title: 'CUBEFOLD',
  tagline: 'Finish the net so it folds into the cube.',
  tips: {
    0: 'The net folds away from you into a cube. Tap a blank square, then a symbol below; Turn spins it. When the folded cube would match the pictures, press Check.',
    4: 'Two symbols are missing. Squares in a row, one apart, end up on opposite sides.',
    9: 'Just one picture of the cube now.',
    14: 'Three missing. Trace how each square meets its neighbours when the edges close up.',
    19: 'Four symbols missing. Start from the two you know.',
  } as Record<number, string>,
  front: 'One side',
  back: 'The other side',
  turn: '⟳ Turn',
  check: 'Check ✓',
  fill: 'Fill every blank square first',
  no: 'That folds into a different cube',
  left: (n: number) => (n === 1 ? '1 check left' : `${n} checks left`),
  why: 'It folds into the cube.',
  lost: 'The right net is shown above.',
};
const es: typeof en = {
  title: 'CUBEFOLD',
  tagline: 'Completa la plantilla para que forme el cubo.',
  tips: {
    0: 'La plantilla se dobla hacia atrás y forma un cubo. Toca una casilla vacía y luego un símbolo; Girar lo rota. Cuando el cubo coincida con las imágenes, pulsa Comprobar.',
    4: 'Faltan dos símbolos. En una fila, las casillas separadas por una acaban en lados opuestos.',
    9: 'Ahora solo hay una imagen del cubo.',
    14: 'Faltan tres. Sigue cómo se juntan los bordes de cada casilla al cerrarse.',
    19: 'Faltan cuatro símbolos. Empieza por los dos que conoces.',
  },
  front: 'Un lado',
  back: 'El otro lado',
  turn: '⟳ Girar',
  check: 'Comprobar ✓',
  fill: 'Primero llena las casillas vacías',
  no: 'Así se forma otro cubo',
  left: (n) => (n === 1 ? 'Queda 1 intento' : `Quedan ${n} intentos`),
  why: 'Se dobla y forma el cubo.',
  lost: 'La plantilla correcta está arriba.',
};
// Chinese
const zh: typeof en = {
  title: '折立方体',
  tagline: '补全展开图，折成这个立方体。',
  tips: {
    0: '展开图向后折成立方体。点空白格，再点下方的符号；“旋转”可转动它。折好的立方体与图片一致时，点“检查”。',
    4: '缺两个符号。同一行里隔一格的两个面，折起来后正好相对。',
    9: '现在只有一张立方体图片了。',
    14: '缺三个。想想边缘合拢时每个格子与谁相邻。',
    19: '缺四个符号。从已知的两个开始。',
  },
  front: '一侧',
  back: '另一侧',
  turn: '⟳ 旋转',
  check: '检查 ✓',
  fill: '请先填满所有空白格',
  no: '折出来的是另一个立方体',
  left: (n) => `还可检查 ${n} 次`,
  why: '正好折成这个立方体。',
  lost: '正确的展开图在上面。',
};

export const STRINGS = { en, es, zh };
