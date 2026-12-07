import type { MetaText } from './kit';

/** Spanish text for `opponent()`. */
export const opponentEs = (easy: string, normal: string, hard: string): Pick<MetaText, 'variantsLabel' | 'choices'> => ({
  variantsLabel: 'Rival',
  choices: {
    easy: { label: 'Fácil', hint: easy },
    normal: { label: 'Normal', hint: normal },
    hard: { label: 'Difícil', hint: hard },
    '2p': { label: '2J', hint: 'Dos jugadores por turnos en un mismo dispositivo' },
  },
});
