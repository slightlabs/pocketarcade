import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '数字熔炉',
  description: '用 + − × ÷ 组合六个数字，达到目标数。五轮，或每日一组。',
  controls: { touch: '点数字、运算符，再点另一个数字', keyboard: '1–6 选数字 · 其他用方向键和空格 · 0 撤销' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '小数字，目标不超过 60' },
    normal: { hint: '目标 101–500，含大数字' },
    hard: { hint: '目标最高 999，只有一个大数字' },
  },
};

export default zh;
