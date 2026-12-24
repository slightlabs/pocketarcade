const en = {
  title: 'FROG HOP',
  tagline: 'Hop along the number line to catch the fly.',
  tips: {
    0: 'Tap a hop to move the frog along the number line. Land right on the fly! Use as few hops as you can.',
    3: 'Watch out for the crocodile 🐊. The frog can’t land there.',
    6: 'Now the line goes to 100. A hop of 10 is ten steps at once.',
    15: 'Hop 9 or 11. That is nearly 10!',
    18: 'The line goes all the way to 1000. Big hops first!',
  } as Record<number, string>,
  hops: (n: number, par: number) => `Hops: ${n}   Fewest: ${par}`,
  croc: 'A crocodile is there!',
  off: 'That’s off the end of the line!',
  long: (par: number) => `There! You can do it in ${par}.`,
};
const es: typeof en = {
  title: 'FROG HOP',
  tagline: 'Salta por la recta numérica y atrapa la mosca.',
  tips: {
    0: 'Toca un salto para mover la rana por la recta. ¡Cae justo en la mosca! Usa los menos saltos que puedas.',
    3: 'Cuidado con el cocodrilo 🐊. La rana no puede caer ahí.',
    6: 'Ahora la recta llega a 100. Un salto de 10 son diez pasos de golpe.',
    15: 'Salta 9 u 11. ¡Es casi 10!',
    18: 'La recta llega hasta 1000. ¡Primero los saltos grandes!',
  },
  hops: (n, par) => `Saltos: ${n}   Mínimo: ${par}`,
  croc: '¡Ahí hay un cocodrilo!',
  off: '¡Eso se sale de la recta!',
  long: (par) => `¡Llegaste! Se puede en ${par}.`,
};
// Chinese
const zh: typeof en = {
  title: '青蛙跳跳',
  tagline: '沿着数轴跳，抓住苍蝇。',
  tips: {
    0: '点一种跳法，让青蛙沿数轴移动。要正好落在苍蝇上！跳的次数越少越好。',
    3: '小心鳄鱼 🐊。青蛙不能落在那里。',
    6: '现在数轴到 100 了。跳 10 就是一次走十步。',
    15: '跳 9 或 11，都差不多是 10！',
    18: '数轴一直到 1000。先跳大的！',
  },
  hops: (n, par) => `跳跃：${n}   最少：${par}`,
  croc: '那里有鳄鱼！',
  off: '超出数轴的尽头了！',
  long: (par) => `到了！其实 ${par} 次就行。`,
};

export const STRINGS = { en, es, zh };
