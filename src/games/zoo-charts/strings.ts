const en = {
  title: 'ZOO CHARTS',
  tagline: 'Count the animals and read the charts.',
  tips: {
    0: 'Count each animal and make its bar the right height with + and −. Other times, look at the chart and answer the question.',
    5: 'Tally marks! Each bundle with a line across is 5.',
    6: 'The chart goes up in twos now. In between two lines is one more.',
    12: 'Picture charts: look at the top to see how many each picture is worth.',
    20: 'Bigger charts and harder questions.',
    24: 'Now the lines go up in fives or tens. Look at the numbers on the side.',
  } as Record<number, string>,
  done: 'Done',
  key: (a: string, n: number) => `${a} = ${n}`,
  ask: {
    count: (a: string) => `How many ${a} are there?`,
    more: (a: string, b: string) => `How many more ${a} than ${b}?`,
    both: (a: string, b: string) => `How many ${a} and ${b} altogether?`,
    all: 'How many animals altogether?',
    most: 'Which is there most of?',
    fewest: 'Which is there fewest of?',
  },
  no: (a: string) => `Count ${a} again`,
};
const es: typeof en = {
  title: 'ZOO CHARTS',
  tagline: 'Cuenta animales y lee gráficos.',
  tips: {
    0: 'Cuenta cada animal y pon su barra a la altura justa con + y −. Otras veces, mira el gráfico y responde la pregunta.',
    5: '¡Marcas de conteo! Cada grupo tachado vale 5.',
    6: 'Ahora el gráfico va de dos en dos. Entre dos líneas hay uno más.',
    12: 'Gráficos con dibujos: mira arriba cuánto vale cada dibujo.',
    20: 'Gráficos más grandes y preguntas más difíciles.',
    24: 'Ahora las líneas van de cinco en cinco o de diez en diez. Mira los números del lado.',
  },
  done: 'Listo',
  key: (a, n) => `${a} = ${n}`,
  ask: {
    count: (a) => `¿Cuántos ${a} hay?`,
    more: (a, b) => `¿Cuántos ${a} más que ${b}?`,
    both: (a, b) => `¿Cuántos ${a} y ${b} hay en total?`,
    all: '¿Cuántos animales hay en total?',
    most: '¿De cuál hay más?',
    fewest: '¿De cuál hay menos?',
  },
  no: (a) => `Cuenta otra vez ${a}`,
};
// Chinese
const zh: typeof en = {
  title: '动物园图表',
  tagline: '数动物，读图表。',
  tips: {
    0: '数一数每种动物，用 + 和 − 把柱子调到正确的高度。有时要看图表回答问题。',
    5: '计数符号！带一条横线的一捆是 5。',
    6: '现在图表每格是 2。两条线中间就是多 1。',
    12: '图画图表：看上方，每个图案代表几只。',
    20: '图表更大，问题更难。',
    24: '现在每格是 5 或 10。看看旁边的数字。',
  },
  done: '完成',
  key: (a, n) => `${a} = ${n}`,
  ask: {
    count: (a) => `${a}有几只？`,
    more: (a, b) => `${a}比${b}多几只？`,
    both: (a, b) => `${a}和${b}一共几只？`,
    all: '一共有几只动物？',
    most: '哪种动物最多？',
    fewest: '哪种动物最少？',
  },
  no: (a) => `再数一数${a}`,
};

export const STRINGS = { en, es, zh };
