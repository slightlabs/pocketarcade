const en = {
  title: 'CAGEWORK',
  tagline: 'Fill the grid so every cage makes its number.',
  tips: {
    0: 'Use 1, 2 and 3 once in each row and column. Each outlined cage must add up to the number in its corner.',
    3: 'Minus cages: take the smaller number from the larger, whichever way round they are.',
    6: 'Four by four: use 1 to 4. Notes let you pencil in what a square could be.',
    11: 'Now cages may multiply or divide too.',
    15: 'The signs are hidden. Any of + − × ÷ might make the number.',
    18: 'Five by five. Begin with the cages that have only one way to work.',
    26: 'Six by six, with bigger cages.',
  } as Record<number, string>,
  why: 'Every row, column and cage works out.',
};
const es: typeof en = {
  title: 'CAGEWORK',
  tagline: 'Llena la cuadrícula para que cada jaula dé su número.',
  tips: {
    0: 'Usa 1, 2 y 3 una vez en cada fila y columna. Cada jaula marcada debe sumar el número de su esquina.',
    3: 'Jaulas de restar: quita el número menor al mayor, estén como estén.',
    6: 'Cuatro por cuatro: usa del 1 al 4. Con Notas apuntas posibilidades.',
    11: 'Ahora las jaulas también multiplican o dividen.',
    15: 'Los signos están ocultos. Vale cualquiera de + − × ÷.',
    18: 'Cinco por cinco. Empieza por las jaulas con una sola solución.',
    26: 'Seis por seis, con jaulas más grandes.',
  },
  why: 'Todas las filas, columnas y jaulas cuadran.',
};
// Chinese
const zh: typeof en = {
  title: '算术笼',
  tagline: '填满网格，让每个笼子算出自己的数。',
  tips: {
    0: '每行每列都用一次 1、2、3。每个框出的笼子里的数加起来要等于角上的数。',
    3: '减法笼：用大数减小数，顺序无所谓。',
    6: '四乘四：用 1 到 4。笔记可以先写下可能的数。',
    11: '现在笼子也可能是乘法或除法。',
    15: '运算符藏起来了。+ − × ÷ 都有可能。',
    18: '五乘五。先从只有一种填法的笼子开始。',
    26: '六乘六，笼子也更大。',
  },
  why: '每行、每列、每个笼子都成立。',
};

export const STRINGS = { en, es, zh };
