const en = {
  title: 'SLICEWISE',
  tagline: 'Set the blade to cut the shape you see.',
  tips: {
    0: 'The red blade cuts the solid in two. Picture the flat face it leaves, and tilt the blade until that face would match the outline, size and all. Then press Cut.',
    4: 'Now you can raise and lower the blade too.',
    10: 'The blade can also turn round. Some cuts have more sides than you would expect.',
    20: 'A cube can give you a triangle, a square, five sides, even six.',
  } as Record<number, string>,
  knobs: { tilt: 'Tilt', turn: 'Turn', lift: 'Height' },
  want: 'Make this',
  yours: 'Your cut',
  cut: 'Cut ✂',
  miss: 'The blade misses the solid',
  no: 'Not that shape',
  left: (n: number) => (n === 1 ? '1 cut left' : `${n} cuts left`),
  why: 'A perfect match.',
  lost: 'The right cut is shown above.',
};
const es: typeof en = {
  title: 'SLICEWISE',
  tagline: 'Coloca la cuchilla para cortar la forma pedida.',
  tips: {
    0: 'La cuchilla roja parte el sólido en dos. Imagina la cara plana que deja e inclínala hasta que coincida con la silueta, también en tamaño. Luego pulsa Cortar.',
    4: 'Ahora también puedes subir y bajar la cuchilla.',
    10: 'La cuchilla también gira. Algunos cortes tienen más lados de lo que crees.',
    20: 'De un cubo puede salir un triángulo, un cuadrado, cinco lados y hasta seis.',
  },
  knobs: { tilt: 'Inclinar', turn: 'Girar', lift: 'Altura' },
  want: 'Haz esta',
  yours: 'Tu corte',
  cut: 'Cortar ✂',
  miss: 'La cuchilla no toca el sólido',
  no: 'No es esa forma',
  left: (n) => (n === 1 ? 'Queda 1 corte' : `Quedan ${n} cortes`),
  why: 'Coincide a la perfección.',
  lost: 'Arriba está el corte correcto.',
};
// Chinese
const zh: typeof en = {
  title: '切面推理',
  tagline: '调整刀片，切出你看到的形状。',
  tips: {
    0: '红色刀片把立体切成两半。想象留下的平面，倾斜刀片直到切面与轮廓一致（大小也要一样），再点“切”。',
    4: '现在刀片还可以升降。',
    10: '刀片也能旋转了。有些切面的边数会出乎意料。',
    20: '立方体能切出三角形、正方形、五边形，甚至六边形。',
  },
  knobs: { tilt: '倾斜', turn: '旋转', lift: '高度' },
  want: '切成这样',
  yours: '你的切面',
  cut: '切 ✂',
  miss: '刀片没碰到立体',
  no: '不是这个形状',
  left: (n) => `还可切 ${n} 次`,
  why: '完全吻合。',
  lost: '正确的切法在上面。',
};

export const STRINGS = { en, es, zh };
