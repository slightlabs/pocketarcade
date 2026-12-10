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

export const STRINGS = { en, es };
