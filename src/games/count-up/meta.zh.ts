import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '数一数',
  description: '数一数图里的形状，点出正确的数字。数数之路共十二个阶段，会加入快看一眼、加法、“多几个”和凑十，还能收集星星；也可以玩十轮快速模式。',
  controls: { touch: '点相符的数字', keyboard: '输入数字，或用方向键和空格' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '最多 5 个，没有干扰' },
    normal: { hint: '最多 10 个，有其他形状' },
    hard: { hint: '最多 15 个，任何颜色都算' },
  },
};

export default zh;
