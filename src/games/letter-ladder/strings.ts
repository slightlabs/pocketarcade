const en = {
  loading: 'Loading words…',
  goal: (from: string, to: string) => `Turn ${from} into ${to}, one letter at a time`,
  status: (n: number, of: number, par: number) => `Ladder ${n} of ${of} · par ${par}`,
  steps: (n: number, par: number) => `Steps ${n} · par ${par}`,
  back: '↶ Back',
  hint: 'Hint',
  hintUsed: 'Hint used',
  enter: 'Enter',
  errors: {
    short: 'Use all four letters',
    unknown: 'Not in the word list',
    notOne: 'Change exactly one letter',
    used: 'Already on the ladder',
  },
  underPar: (n: number, par: number) => (n < par ? `Under par! ${n} steps` : `Par! ${n} steps`),
  overPar: (n: number, par: number) => `${n} steps (par ${par})`,
  share: (score: number, pars: number, of: number) => `Letter Ladder: ${score} points, ${pars}/${of} ladders at par or better`,
};

const es: typeof en = {
  loading: 'Cargando palabras…',
  goal: (from, to) => `Convierte ${from} en ${to}, letra a letra`,
  status: (n, of, par) => `Escalera ${n} de ${of} · par ${par}`,
  steps: (n, par) => `Pasos ${n} · par ${par}`,
  back: '↶ Atrás',
  hint: 'Pista',
  hintUsed: 'Pista usada',
  enter: 'Enviar',
  errors: {
    short: 'Usa las cuatro letras',
    unknown: 'No está en la lista (en inglés)',
    notOne: 'Cambia exactamente una letra',
    used: 'Ya está en la escalera',
  },
  underPar: (n, par) => (n < par ? `¡Bajo par! ${n} pasos` : `¡Par! ${n} pasos`),
  overPar: (n, par) => `${n} pasos (par ${par})`,
  share: (score, pars, of) => `Letter Ladder: ${score} puntos, ${pars}/${of} escaleras en par o mejor`,
};

export const STRINGS = { en, es };
