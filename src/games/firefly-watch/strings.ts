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
// Chinese
const zh: typeof en = {
  title: '萤火虫追踪',
  tagline: '盯住闪过的那几只。',
  tips: {
    0: '几只萤火虫会闪黄光，然后全都变得一样，四处飞舞。停下后点出闪过的那几只。共三轮，尽量别漏掉。',
    6: '现在要追踪三只。看着它们的中间，而不是逐个追。',
    10: '现在有灌木了。萤火虫飞到后面时仍在继续飞。',
    18: '要追踪五只。把它们想象成一个图形的顶点。',
  },
  look: (n) => `记住这 ${n} 只`,
  follow: '盯住它们…',
  pick: (n) => `捉住闪过的 ${n} 只`,
  round: (n, of) => `第 ${n}/${of} 轮`,
  good: '全都找到了！',
  miss: (n) => `跟丢了 ${n} 只`,
  why: (got, of) => `${of} 只里你跟住了 ${got} 只。`,
};

export const STRINGS = { en, es, zh };
