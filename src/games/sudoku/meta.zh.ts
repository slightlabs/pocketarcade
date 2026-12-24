import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '数独',
  description: '填满网格，让每行、每列、每宫都有 1 到 9。每局都是新题。',
  controls: { touch: '点格子，再点数字', keyboard: '方向键移动，1–9 填入，0 或退格擦除，空格切换笔记' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '开局 40 个提示数' },
    normal: { hint: '32 个提示数' },
    hard: { hint: '26 个提示数' },
  },
};

export default zh;
