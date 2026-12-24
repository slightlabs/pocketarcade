const en = {
  title: 'BUBBLE BONDS',
  tagline: 'Which numbers go together?',
  tips: {
    0: 'Pop two bubbles that add up to the number at the top.',
    8: 'Make 100! Think of the tens: 3 and 7 make 10, so 30 and 70 make 100.',
    11: 'Now pick three bubbles that add up to the number.',
    17: 'Something new: find two numbers that are just so far apart.',
    24: 'Now multiply. Which two numbers times each other make the number?',
    27: 'Three bubbles again, with bigger numbers.',
  } as Record<number, string>,
  ask: { add: (n: number) => `Make ${n}`, gap: (n: number) => `Find two that are ${n} apart`, times: (n: number) => `Multiply to make ${n}` },
};
const es: typeof en = {
  title: 'BUBBLE BONDS',
  tagline: '¿Qué números van juntos?',
  tips: {
    0: 'Explota dos burbujas que sumen el número de arriba.',
    8: '¡Suma 100! Piensa en las decenas: 3 y 7 son 10, así que 30 y 70 son 100.',
    11: 'Ahora elige tres burbujas que sumen el número.',
    17: 'Algo nuevo: busca dos números con esa diferencia.',
    24: 'Ahora multiplica. ¿Qué dos números multiplicados dan el número?',
    27: 'Otra vez tres burbujas, con números más grandes.',
  },
  ask: { add: (n) => `Suma ${n}`, gap: (n) => `Dos con diferencia de ${n}`, times: (n) => `Multiplica para dar ${n}` },
};
// Chinese
const zh: typeof en = {
  title: '数字泡泡',
  tagline: '哪些数字是好朋友？',
  tips: {
    0: '戳破两个加起来等于上方数字的泡泡。',
    8: '凑成 100！想想整十数：3 和 7 凑成 10，所以 30 和 70 凑成 100。',
    11: '现在选三个加起来等于目标的泡泡。',
    17: '新玩法：找出两个正好相差这么多的数。',
    24: '现在来乘法。哪两个数相乘等于目标？',
    27: '又是三个泡泡，数字更大。',
  },
  ask: { add: (n) => `凑成 ${n}`, gap: (n) => `找出相差 ${n} 的两个数`, times: (n) => `相乘得 ${n}` },
};

export const STRINGS = { en, es, zh };
