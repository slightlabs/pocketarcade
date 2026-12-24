import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '方块拼拼',
  description: '把形状拖到棋盘上，填满一行或一列即可清除。',
  controls: { touch: '把形状拖到棋盘上', keyboard: '方向键移动，空格放置（或切换形状）' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '小形状更多' },
    normal: { hint: '均衡搭配' },
    hard: { hint: '大形状更多' },
  },
};

export default zh;
