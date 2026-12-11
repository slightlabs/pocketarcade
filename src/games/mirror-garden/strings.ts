const en = {
  title: 'MIRROR GARDEN',
  tagline: 'Plant the other half of the garden.',
  tips: {
    0: 'The blue line is a mirror. Tap the empty side to plant flowers, so that both sides match. Each flower must be just as far from the mirror.',
    3: 'More than one kind of flower. Pick the flower first.',
    6: 'Now a mirror can lie flat, like the edge of a pond.',
    10: 'Two mirrors! Plant all three empty corners.',
    17: 'A slanted mirror. Tilt your head to see it.',
  } as Record<number, string>,
  say: 'Make both sides match',
  done: 'Done',
  more: (n: number) => (n === 1 ? '1 flower is missing' : `${n} flowers are missing`),
  wrong: (n: number) => (n === 1 ? '1 flower is in the wrong place' : `${n} flowers are in the wrong place`),
};
const es: typeof en = {
  title: 'MIRROR GARDEN',
  tagline: 'Planta la otra mitad del jardín.',
  tips: {
    0: 'La línea azul es un espejo. Toca el lado vacío para plantar flores, hasta que los dos lados sean iguales. Cada flor debe quedar a la misma distancia del espejo.',
    3: 'Más de un tipo de flor. Elige primero la flor.',
    6: 'Ahora el espejo puede estar tumbado, como la orilla de un estanque.',
    10: '¡Dos espejos! Planta las tres esquinas vacías.',
    17: 'Un espejo inclinado. Ladea la cabeza para verlo.',
  },
  say: 'Haz que los lados coincidan',
  done: 'Listo',
  more: (n) => (n === 1 ? 'Falta 1 flor' : `Faltan ${n} flores`),
  wrong: (n) => (n === 1 ? '1 flor está fuera de sitio' : `${n} flores están fuera de sitio`),
};
export const STRINGS = { en, es };
