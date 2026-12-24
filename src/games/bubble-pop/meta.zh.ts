import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '泡泡射手',
  description: '瞄准、反弹，凑齐三个同色泡泡就能消除。让整串掉落可得高分。',
  controls: { touch: '拖动瞄准，松手发射。点自己的泡泡可交换', keyboard: '← → 瞄准，空格发射，↓ 交换' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '4 种颜色，顶板下降慢' },
    normal: { hint: '5 种颜色' },
    hard: { hint: '6 种颜色，顶板下降快' },
  },
};

export default zh;
