import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '算术笼',
  description: '在网格里填数字，行列都不重复，且每个笼子用标出的运算（加、减、乘、除）得出目标数。三十关（部分隐藏运算符）加无尽模式。',
  controls: { touch: '点格子，再点数字', keyboard: '方向键移动，空格选择，1–6 填入' },
  scoreLabel: '分',
};

export default zh;
