const en = {
  status: (set: number, you: number, cpu: number) => `Set ${set} · You ${you} – ${cpu} CPU`,
  you: 'YOU',
  rivals: ['Rookie Rae', 'Curvy Kit', 'The Wall', 'Zip', 'Professor Spin', 'Flash', 'Old Iron', 'The Champion'],
  traits: ['Wide paddle, easy-going', 'Bends the odd return', 'A huge paddle, slow feet', 'Tiny paddle, quick as lightning', 'Curves everything', 'Small, fast and sharp', 'Big, crafty and accurate', 'The best there is'],
  set: (n: number) => (n > 8 ? `Rematch ${n - 7}` : `Set ${n} of 8`),
  smash: 'SMASH READY',
};

const es: typeof en = {
  status: (set, you, cpu) => `Set ${set} · Tú ${you} – ${cpu} CPU`,
  you: 'TÚ',
  rivals: ['Novata Rae', 'Kit la Curva', 'El Muro', 'Zip', 'Profesor Efecto', 'Flash', 'Viejo Hierro', 'La Campeona'],
  traits: ['Pala ancha, sin prisas', 'Curva alguna devolución', 'Pala enorme, pies lentos', 'Pala diminuta, rapidísima', 'Lo curva todo', 'Pequeña, rápida y certera', 'Grande, astuto y preciso', 'La mejor que hay'],
  set: (n) => (n > 8 ? `Revancha ${n - 7}` : `Set ${n} de 8`),
  smash: 'REMATE LISTO',
};

// Chinese
const zh: typeof en = {
  status: (set, you, cpu) => `第 ${set} 局 · 你 ${you} – ${cpu} 电脑`,
  you: '你',
  rivals: ['新手蕾', '弧线基特', '铜墙', '闪客', '旋转教授', '闪电', '老铁', '冠军'],
  traits: ['宽球拍，性子随和', '偶尔打出弧线', '巨大球拍，脚步慢', '小球拍，快如闪电', '每球都带旋转', '小巧、快速、犀利', '高大、老练、精准', '无人能敌'],
  set: (n) => (n > 8 ? `再战 ${n - 7}` : `第 ${n}/8 局`),
  smash: '扣杀就绪',
};

export const STRINGS = { en, es, zh };
