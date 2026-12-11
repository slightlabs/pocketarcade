const en = {
  title: 'FIREFLY WATCH',
  tagline: 'Keep your eye on the ones that flashed.',
  tips: {
    0: 'Some fireflies flash yellow. Then they all look the same and fly about. When they settle, tap the ones that flashed. Three rounds: try not to miss any.',
    6: 'Three to follow now. Look at the middle of the group rather than chasing each one.',
    10: 'There are bushes now. A firefly keeps flying when it goes behind one.',
    18: 'Five to follow. Picture them as the corners of a shape.',
  } as Record<number, string>,
  look: (n: number) => `Remember these ${n}`,
  follow: 'Follow them…',
  pick: (n: number) => `Net the ${n} that flashed`,
  round: (n: number, of: number) => `Round ${n} of ${of}`,
  good: 'All of them!',
  miss: (n: number) => (n === 1 ? 'You lost one' : `You lost ${n}`),
  why: (got: number, of: number) => `You kept track of ${got} out of ${of}.`,
};
const es: typeof en = {
  title: 'FIREFLY WATCH',
  tagline: 'No pierdas de vista a las que brillaron.',
  tips: {
    0: 'Algunas luciérnagas brillan. Luego todas se ven iguales y vuelan. Cuando se posen, toca las que brillaron. Son tres rondas: intenta no fallar ninguna.',
    6: 'Ahora hay que seguir a tres. Mira el centro del grupo en vez de perseguirlas.',
    10: 'Ahora hay arbustos. La luciérnaga sigue volando por detrás.',
    18: 'Cinco a la vez. Imagina que son las esquinas de una figura.',
  },
  look: (n) => `Recuerda estas ${n}`,
  follow: 'Síguelas…',
  pick: (n) => `Atrapa las ${n} que brillaron`,
  round: (n, of) => `Ronda ${n} de ${of}`,
  good: '¡Todas!',
  miss: (n) => (n === 1 ? 'Perdiste una' : `Perdiste ${n}`),
  why: (got, of) => `Seguiste ${got} de ${of}.`,
};
export const STRINGS = { en, es };
