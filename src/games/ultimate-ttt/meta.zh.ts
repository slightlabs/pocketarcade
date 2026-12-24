import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '终极井字棋',
  description: '九盘井字棋合为一盘。你落子的位置决定对手下一步必须在哪里下。',
  controls: { touch: '在发光的小棋盘里点格子', keyboard: '方向键移动，空格落子' },
  scoreLabel: '分',
  variantsLabel: '对手',
  choices: {
    easy: { hint: '会犯错' },
    normal: { hint: '往前想几步' },
    hard: { hint: '想得更远' },
    '2p': { label: '双人', hint: '两人轮流使用同一设备' },
  },
};

export default zh;
