import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '规律感知',
  description: '智力测试风格的谜题：找出下一个数字或缺失的一块。每次作答后都会讲解规则。',
  controls: { touch: '点四个答案之一', keyboard: '1–4 作答 · 也可用方向键和空格' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '从简单步骤开始' },
    normal: { hint: '从第 2 级开始' },
    hard: { hint: '从第 4 级开始：质数、交织数列' },
  },
};

export default zh;
