import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '数和',
  description: '数字版填字游戏：每段填入 1–9 中不同的数字，使其总和等于提示数。',
  controls: { touch: '点白格，再点数字；⌫ 清除', keyboard: '方向键移动，1–9 填入，0 或退格清除，空格提示' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '5×5 网格' },
    normal: { hint: '7×7 网格' },
    hard: { hint: '8×8 网格' },
  },
};

export default zh;
