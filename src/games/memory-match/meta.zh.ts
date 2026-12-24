import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '记忆翻牌',
  description: '每次翻两张牌，记住图形的位置，找出所有配对。贴纸之路共十五张棋盘：后面会出现“双胞胎”（同形不同色），翻错时还会交换两张牌。翻得少最多得三颗星，也可自选大小快速玩一局。',
  controls: { touch: '点牌翻开', keyboard: '方向键移动，空格翻牌' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '6 对' },
    normal: { hint: '8 对' },
    hard: { hint: '10 对' },
  },
};

export default zh;
