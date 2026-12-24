const en = {
  title: 'SKYLINE',
  tagline: 'Place towers so every view from the edge is right.',
  tips: {
    0: 'Fill each row and column with towers 1 to 4, no repeats. An edge number says how many towers you see from there: tall towers hide shorter ones behind them. 1 means the tallest is right in front.',
    4: 'Use Notes to pencil in what a square could be. A 4 at the edge means 1, 2, 3, 4 going up.',
    10: 'Five by five now, and some edges say nothing.',
    21: 'Six by six. Find the tallest towers first.',
  } as Record<number, string>,
  why: 'Every edge now sees the right number of towers.',
};
const es: typeof en = {
  title: 'SKYLINE',
  tagline: 'Coloca torres para que cada vista desde el borde sea correcta.',
  tips: {
    0: 'Llena cada fila y columna con torres del 1 al 4, sin repetir. El número del borde dice cuántas torres se ven desde ahí: las altas tapan a las bajas. Un 1 es que la más alta está delante.',
    4: 'Usa Notas para apuntar posibilidades. Un 4 en el borde es 1, 2, 3, 4 subiendo.',
    10: 'Ahora cinco por cinco, y algunos bordes no dicen nada.',
    21: 'Seis por seis. Busca primero las torres más altas.',
  },
  why: 'Desde cada borde se ve ya el número correcto de torres.',
};
// Chinese
const zh: typeof en = {
  title: '天际线',
  tagline: '摆好高楼，让每一侧的视野都正确。',
  tips: {
    0: '每行每列放 1 到 4 层的楼，不能重复。边缘的数字表示从那里能看到几座楼：高楼会挡住后面的矮楼。1 表示最高的就在最前面。',
    4: '用“笔记”先写下格子里可能的数。边上的 4 表示依次是 1、2、3、4。',
    10: '现在是五乘五，有些边没有提示。',
    21: '六乘六。先找出最高的楼。',
  },
  why: '现在每一侧看到的楼数都对了。',
};

export const STRINGS = { en, es, zh };
