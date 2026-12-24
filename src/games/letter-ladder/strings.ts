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

// Chinese
const zh: typeof en = {
  loading: '正在加载单词…',
  goal: (from, to) => `把 ${from} 变成 ${to}，每次改一个字母`,
  status: (n, of, par) => `阶梯 ${n}/${of} · 标准 ${par}`,
  steps: (n, par) => `步数 ${n} · 标准 ${par}`,
  back: '↶ 退回',
  hint: '提示',
  hintUsed: '已用提示',
  enter: '确定',
  errors: {
    short: '要用满四个字母',
    unknown: '词表里没有',
    notOne: '只能改一个字母',
    used: '阶梯上已经有了',
  },
  underPar: (n, par) => (n < par ? `低于标准！${n} 步` : `达到标准！${n} 步`),
  overPar: (n, par) => `${n} 步（标准 ${par}）`,
  share: (score, pars, of) => `单词阶梯：${score} 分，${of} 座阶梯中 ${pars} 座达标`,
};

export const STRINGS = { en, es, zh };
