import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '速算',
  description: '六十秒心算：乘法表、混合运算或分数。保持连对！',
  controls: { touch: '点数字键盘（答案自动检查）或四个答案之一', keyboard: '输入答案 · 退格修改 · 分数用 1–4' },
  scoreLabel: '分',
  variantsLabel: '练习',
  choices: {
    tables: { label: '乘法表', hint: '乘法表及对应的除法' },
    mixed: { label: '混合', hint: '+ − × ÷，越来越难' },
    fractions: { label: '分数', hint: '约分、相加、求一个数的几分之几' },
  },
};

export default zh;
