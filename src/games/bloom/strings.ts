const en = {
  cpu: (n: number) => `${n} CPU`,
  status: (round: number, you: number, cpu: number) => `Round ${round} · You ${you} – ${cpu} CPU`,
  levels: { easy: 'Easy', normal: 'Normal', hard: 'Hard' } as Record<string, string>,
  share: (result: 'won' | 'drew' | 'lost', you: number, cpu: number, level: string, points: number) =>
    `PocketArcade Bloom · ${result} ${you}–${cpu} on ${level} · ${points} points`,
  you: (n: number) => `You ${n}`,
  full: 'Garden full',
  round: (n: number) => `Round ${n}`,
  tapSoil: 'Tap soil to see what it would grow',
  cpuPlants: 'The computer plants…',
  grows: (n: number) => (n ? `The garden grows: ${n} changed` : 'The garden grows'),
  win: (a: number, b: number) => `You win ${a}–${b}!`,
  draw: (a: number, b: number) => `A draw, ${a}–${b}`,
  lose: (a: number, b: number) => `The computer wins ${a}–${b}`,
  plant: (gain: number) => `Tap again to plant${gain > 0 ? `: +${gain} more if left alone` : ''}`,
  rules: [
    'Soil blooms with 3+ neighbours of one colour.',
    'A flower turns when 4+ rivals outnumber its friends by 2.',
    'Dashed soil would bloom for you if left alone.',
  ],
  undo: '↶ Undo',
  plantBtn: '✿ Plant',
};

const es: typeof en = {
  cpu: (n) => `${n} CPU`,
  status: (round, you, cpu) => `Ronda ${round} · Tú ${you} – ${cpu} CPU`,
  levels: { easy: 'Fácil', normal: 'Normal', hard: 'Difícil' },
  share: (result, you, cpu, level, points) =>
    `PocketArcade Bloom · ${{ won: 'victoria', drew: 'empate', lost: 'derrota' }[result]} ${you}–${cpu} en ${level} · ${points} puntos`,
  you: (n) => `Tú ${n}`,
  full: 'Jardín lleno',
  round: (n) => `Ronda ${n}`,
  tapSoil: 'Toca la tierra para ver qué crecería',
  cpuPlants: 'La máquina planta…',
  grows: (n) => (n ? `El jardín crece: ${n} cambios` : 'El jardín crece'),
  win: (a, b) => `¡Ganas ${a}–${b}!`,
  draw: (a, b) => `Empate, ${a}–${b}`,
  lose: (a, b) => `Gana la máquina ${a}–${b}`,
  plant: (gain) => `Toca otra vez para plantar${gain > 0 ? `: +${gain} si nadie lo toca` : ''}`,
  rules: [
    'La tierra florece con 3+ vecinas de un color.',
    'Una flor cambia si 4+ rivales superan a sus amigas por 2.',
    'La tierra punteada florecería para ti si nadie la toca.',
  ],
  undo: '↶ Deshacer',
  plantBtn: '✿ Plantar',
};

// Chinese
const zh: typeof en = {
  cpu: (n) => `${n} 电脑`,
  status: (round, you, cpu) => `第 ${round} 轮 · 你 ${you} – ${cpu} 电脑`,
  levels: { easy: '简单', normal: '普通', hard: '困难' },
  share: (result, you, cpu, level, points) =>
    `PocketArcade 繁花盛开 · ${level}难度 ${you}–${cpu} ${result === 'won' ? '获胜' : result === 'drew' ? '平局' : '落败'} · ${points} 分`,
  you: (n) => `你 ${n}`,
  full: '花园满了',
  round: (n) => `第 ${n} 轮`,
  tapSoil: '点泥土，看看会长出什么',
  cpuPlants: '电脑正在种…',
  grows: (n) => (n ? `花园生长：${n} 处变化` : '花园生长'),
  win: (a, b) => `你以 ${a}–${b} 获胜！`,
  draw: (a, b) => `平局，${a}–${b}`,
  lose: (a, b) => `电脑以 ${a}–${b} 获胜`,
  plant: (gain) => `再点一次种下${gain > 0 ? `：若不受干扰，再多 ${gain} 朵` : ''}`,
  rules: [
    '周围有 3 个以上同色邻居的泥土会开花。',
    '对方邻居达到 4 个以上且比己方多 2 个时，花会变色。',
    '虚线泥土若不受干扰，会为你开花。',
  ],
  undo: '↶ 撤销',
  plantBtn: '✿ 种下',
};

export const STRINGS = { en, es, zh };
