const en = {
  status: (set: number, you: number, cpu: number) => `Set ${set} · You ${you} – ${cpu} CPU`,
  you: 'YOU',
};

const es: typeof en = {
  status: (set, you, cpu) => `Set ${set} · Tú ${you} – ${cpu} CPU`,
  you: 'TÚ',
};

export const STRINGS = { en, es };
