import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '麻将连连看',
  description: '配对可以移动的牌，清空牌堆。每一局都有解。',
  controls: { touch: '点两张相同的可移动牌', keyboard: '← → 选可移动的牌，空格选中，↑ 提示，↓ 撤销，0 洗牌' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '72 张牌' },
    normal: { hint: '108 张牌' },
    hard: { hint: '136 张牌' },
  },
};

export default zh;
