import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '填词拼图',
  description: '没有提示的填字游戏：把列出的英文单词全部放进网格，让交叉处都吻合。',
  controls: { touch: '点一处空位，再点单词；再点已填的位置可清除', keyboard: '方向键移动，空格选空位，再用方向键和空格选单词，0 清除' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '6 个单词' },
    normal: { hint: '9 个单词' },
    hard: { hint: '12 个单词' },
  },
};

export default zh;
