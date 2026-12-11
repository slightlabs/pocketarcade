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
export const STRINGS = { en, es };
