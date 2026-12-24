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

// Chinese
const zh: typeof en = {
  status: (s) => (s === 'big' ? '大图' : '小图'),
  progress: (pct) => `已涂 ${pct}%`,
  slips: (n) => (n ? `${n} 次涂错` : '没有涂错'),
  done: '完成！',
  lovely: '画得真好！',
  left: (n) => (n ? `这个颜色还剩 ${n} 格` : '换一个颜色吧'),
  names: { heart: '爱心', fish: '鱼', mushroom: '蘑菇', house: '房子', rocket: '火箭', tree: '苹果树', cat: '猫', sailboat: '帆船' },
  share: (name, slips) => `我在《数字填色》里画了${name}${slips ? '' : '，一格都没涂错'}！`,
};

export const STRINGS = { en, es, zh };
