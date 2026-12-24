import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '单词阶梯',
  description: '每次改一个字母，把一个英文单词变成另一个。每一步都必须是真实的单词。',
  controls: { touch: '点字母，再点“确定”；点某一级可退回去', keyboard: '输入单词，回车添加，0 退回一级，1 提示' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '标准 2 到 4 步' },
    normal: { hint: '标准 3 到 5 步' },
    hard: { hint: '标准 4 到 6 步' },
  },
};

export default zh;
