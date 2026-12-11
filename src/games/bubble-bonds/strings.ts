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
export const STRINGS = { en, es };
