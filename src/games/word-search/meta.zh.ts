import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '找单词',
  description: '找出同一主题的隐藏英文单词。划过字母把它们圈出来。',
  controls: { touch: '划过单词，或点它的首尾字母', keyboard: '方向键移动，空格标记起点和终点，0 提示' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '8×8，横向和纵向' },
    normal: { hint: '10×10，含斜向' },
    hard: { hint: '11×11，任意方向' },
  },
};

export default zh;
