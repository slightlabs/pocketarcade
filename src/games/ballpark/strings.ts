const en = {
  title: 'BALLPARK',
  tagline: 'About how many? And how sure are you?',
  tips: {
    0: 'Judge each amount by eye, then drag the two ends to make a range you think holds the answer. A narrow range scores more, but if the answer is outside it you get nothing. Five rounds.',
    2: 'New: what part of the board is coloured in?',
    4: 'New: add up the prices, roughly. They don’t stay long.',
    6: 'New: how wide is the angle, in degrees?',
    8: 'New: a multiplication to work out roughly.',
  } as Record<number, string>,
  ask: { dots: 'How many dots?', length: 'How long is the lower bar?', part: 'What percentage is orange?', angle: 'How many degrees?', sum: 'What do they add up to?', times: 'What is the answer, roughly?' },
  round: (n: number, of: number) => `${n} of ${of}`,
  show: 'Show me',
  lock: 'Lock in',
  next: 'Next ➜',
  points: (n: number) => (n ? `+${n} points` : 'Outside your range'),
  was: (n: number) => `It was ${n}`,
  score: (n: number) => `Score: ${n}`,
  why: (mean: number) => `${mean} points a round. 55 earns three stars.`,
};
const es: typeof en = {
  title: 'BALLPARK',
  tagline: '¿Cuánto, más o menos? ¿Con qué seguridad?',
  tips: {
    0: 'Calcula a ojo y arrastra los dos extremos para hacer un margen que contenga la respuesta. Uno estrecho da más puntos, pero si la respuesta queda fuera no hay nada. Cinco rondas.',
    2: 'Nuevo: ¿qué parte del tablero está pintada?',
    4: 'Nuevo: suma los precios a ojo. Se ven poco tiempo.',
    6: 'Nuevo: ¿cuántos grados tiene el ángulo?',
    8: 'Nuevo: una multiplicación para calcular por encima.',
  },
  ask: { dots: '¿Cuántos puntos hay?', length: '¿Cuánto mide la barra de abajo?', part: '¿Qué porcentaje es naranja?', angle: '¿Cuántos grados?', sum: '¿Cuánto suman?', times: '¿Cuánto da, más o menos?' },
  round: (n, of) => `${n} de ${of}`,
  show: 'Mostrar',
  lock: 'Confirmar',
  next: 'Siguiente ➜',
  points: (n) => (n ? `+${n} puntos` : 'Fuera de tu margen'),
  was: (n) => `Era ${n}`,
  score: (n) => `Puntos: ${n}`,
  why: (mean) => `${mean} puntos por ronda. Con 55 hay tres estrellas.`,
};
// Chinese
const zh: typeof en = {
  title: '大概其估算',
  tagline: '大约有多少？你有多大把握？',
  tips: {
    0: '用眼睛估计数量，再拖动两端，设定你认为包含答案的范围。范围越窄得分越高，但答案落在范围外就没有分。共五轮。',
    2: '新题型：板子涂色的部分占多少？',
    4: '新题型：粗略地把价格加起来。它们很快会消失。',
    6: '新题型：这个角有多少度？',
    8: '新题型：粗略算一道乘法。',
  },
  ask: { dots: '有多少个点？', length: '下面那条有多长？', part: '橙色占百分之几？', angle: '多少度？', sum: '加起来是多少？', times: '答案大约是多少？' },
  round: (n, of) => `${n}/${of}`,
  show: '给我看',
  lock: '锁定',
  next: '下一题 ➜',
  points: (n) => (n ? `+${n} 分` : '不在你的范围内'),
  was: (n) => `答案是 ${n}`,
  score: (n) => `得分：${n}`,
  why: (mean) => `平均每轮 ${mean} 分。55 分可得三颗星。`,
};

export const STRINGS = { en, es, zh };
