import type { Size } from './logic';

const en = {
  status: (s: Size): string => (s === 'big' ? 'Big picture' : 'Small picture'),
  progress: (pct: number) => `${pct}% painted`,
  slips: (n: number) => (n ? `${n} slip${n === 1 ? '' : 's'}` : 'No slips'),
  done: 'Finished!',
  lovely: 'Lovely work!',
  left: (n: number) => (n ? `${n} cell${n === 1 ? '' : 's'} left in this colour` : 'Pick another colour'),
  names: { heart: 'Heart', fish: 'Fish', mushroom: 'Mushroom', house: 'House', rocket: 'Rocket', tree: 'Apple tree', cat: 'Cat', sailboat: 'Sailboat' },
  share: (name: string, slips: number) => `I painted a ${name.toLowerCase()} in Colour by Number${slips ? '' : ' with no slips'}!`,
};

const es: typeof en = {
  status: (s) => (s === 'big' ? 'Dibujo grande' : 'Dibujo pequeño'),
  progress: (pct) => `${pct}% pintado`,
  slips: (n) => (n ? `${n} fallo${n === 1 ? '' : 's'}` : 'Sin fallos'),
  done: '¡Terminado!',
  lovely: '¡Qué bonito!',
  left: (n) => (n ? `Quedan ${n} casilla${n === 1 ? '' : 's'} de este color` : 'Elige otro color'),
  names: { heart: 'Corazón', fish: 'Pez', mushroom: 'Seta', house: 'Casa', rocket: 'Cohete', tree: 'Manzano', cat: 'Gato', sailboat: 'Velero' },
  share: (name, slips) => `¡He pintado: ${name.toLowerCase()} en Colorea por números${slips ? '' : ' sin fallos'}!`,
};

export const STRINGS = { en, es };
