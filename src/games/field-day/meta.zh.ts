import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '围田乐',
  description: '把农场围成一块块田，每块正好和牌子上的数字一样大。看得见、画得出的乘法表。适合 7 到 8 岁。',
  controls: { touch: '围绕每块牌子拖出一块田', keyboard: '方向键移动，空格标记两个角' },
  scoreLabel: '分',
};

export default zh;
