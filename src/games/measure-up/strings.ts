const en = {
  title: 'MEASURE UP',
  tagline: 'Cut it, pour it, weigh it. Just right!',
  tips: {
    0: 'Read the scale and make exactly the amount asked. Drag the marker, or use the buttons, then tap Done.',
    3: 'Not every mark has a number now. Count on from the number before.',
    6: 'Some ribbons don’t start at 0. Think about how long they are from end to end.',
    9: 'The numbers go up in tens. Half way between two marks is 5.',
    15: 'Look carefully: how much is each small mark worth?',
    21: 'Now the scale goes up to 1000.',
  } as Record<number, string>,
  ask: { ribbon: 'Cut a ribbon', jug: 'Pour the juice to', scales: 'Weigh out', heat: 'Heat the water to' },
  done: 'Done',
  more: 'A bit more than that',
  less: 'A bit less than that',
};
const es: typeof en = {
  title: 'MEASURE UP',
  tagline: 'Corta, vierte y pesa. ¡Justo!',
  tips: {
    0: 'Lee la escala y prepara justo lo que se pide. Arrastra el marcador o usa los botones y toca Listo.',
    3: 'Ahora no todas las marcas tienen número. Cuenta desde el número anterior.',
    6: 'Algunas cintas no empiezan en 0. Piensa cuánto miden de punta a punta.',
    9: 'Los números van de diez en diez. A mitad entre dos marcas hay 5.',
    15: 'Fíjate bien: ¿cuánto vale cada marca pequeña?',
    21: 'Ahora la escala llega a 1000.',
  },
  ask: { ribbon: 'Corta una cinta de', jug: 'Sirve zumo hasta', scales: 'Pesa', heat: 'Calienta el agua a' },
  done: 'Listo',
  more: 'Un poco más',
  less: 'Un poco menos',
};
// Chinese
const zh: typeof en = {
  title: '量一量',
  tagline: '剪一剪、倒一倒、称一称，正正好！',
  tips: {
    0: '看刻度，做出正好的量。拖动标记或用按钮，再点“完成”。',
    3: '现在不是每个刻度都有数字。从前面的数字往后数。',
    6: '有些丝带不从 0 开始。想想从头到尾有多长。',
    9: '数字十个十个地增加。两个刻度的正中间是 5。',
    15: '仔细看：每个小刻度代表多少？',
    21: '现在刻度到 1000 了。',
  },
  ask: { ribbon: '剪丝带', jug: '倒果汁到', scales: '称出', heat: '把水加热到' },
  done: '完成',
  more: '还要再多一点',
  less: '要再少一点',
};

export const STRINGS = { en, es, zh };
