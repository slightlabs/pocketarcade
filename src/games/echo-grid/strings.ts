const en = {
  round: (n: number) => `Round ${n}`,
  length: (n: number) => `Path of ${n}`,
  status: (round: number, length: number, lives: number) => `Round ${round} · path of ${length} · ♥ ${lives}`,
  ready: 'Get ready…',
  backwardsReady: 'Backwards round! Tap it in reverse',
  watch: 'Watch the path…',
  yourTurn: (done: number, of: number) => `Your turn: ${done}/${of}`,
  yourTurnBack: (done: number, of: number) => `Backwards: ${done}/${of}`,
  passed: (p: number) => `Well remembered! +${p}`,
  slip: 'Not that one: the green one was next',
  tips: [
    'Tip: say it to yourself as you watch, like “top, middle, corner”.',
    'Tip: see the path as a shape, like a letter or a zigzag.',
    'Tip: split long paths into chunks of three.',
  ],
  longest: 'Longest path',
  backLine: (passed: number, tried: number) => `Backwards rounds: ${passed} of ${tried} remembered.`,
  spanNote: 'Most people hold 4 to 7 steps in mind; chunking helps you go further.',
  share: (longest: number) => `PocketArcade Echo Grid · remembered a path of ${longest}`,
};

const es: typeof en = {
  round: (n) => `Ronda ${n}`,
  length: (n) => `Camino de ${n}`,
  status: (round, length, lives) => `Ronda ${round} · camino de ${length} · ♥ ${lives}`,
  ready: 'Prepárate…',
  backwardsReady: '¡Ronda al revés! Tócalo del final al principio',
  watch: 'Mira el camino…',
  yourTurn: (done, of) => `Tu turno: ${done}/${of}`,
  yourTurnBack: (done, of) => `Al revés: ${done}/${of}`,
  passed: (p) => `¡Bien recordado! +${p}`,
  slip: 'Esa no: tocaba la verde',
  tips: [
    'Truco: dilo para ti mientras miras, como «arriba, centro, esquina».',
    'Truco: imagina el camino como una forma, una letra o un zigzag.',
    'Truco: divide los caminos largos en grupos de tres.',
  ],
  longest: 'Camino más largo',
  backLine: (passed, tried) => `Rondas al revés: recordaste ${passed} de ${tried}.`,
  spanNote: 'La mayoría recuerda de 4 a 7 pasos; agruparlos ayuda a llegar más lejos.',
  share: (longest) => `PocketArcade Echo Grid · recordé un camino de ${longest}`,
};

export const STRINGS = { en, es };
