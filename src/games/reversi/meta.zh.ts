import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '黑白棋',
  description: '把对手的棋子夹在中间就能翻转。棋盘填满时棋子多者获胜。',
  controls: { touch: '点格子落子', keyboard: '方向键移动，空格落子' },
  scoreLabel: '分',
  variantsLabel: '对手',
  choices: {
    easy: { hint: '只顾多翻子' },
    normal: { hint: '往前想两步' },
    hard: { hint: '往前想四步' },
    '2p': { label: '双人', hint: '两人轮流使用同一设备' },
  },
};

export default zh;
