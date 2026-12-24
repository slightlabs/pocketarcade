import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '西洋跳棋',
  description: '斜向跳吃对手的棋子，把自己的升为王。能吃必须吃。',
  controls: { touch: '点棋子，再点落点（连跳时逐步点）', keyboard: '方向键移动，空格选棋子和落点，0 取消' },
  scoreLabel: '分',
  variantsLabel: '对手',
  choices: {
    easy: { hint: '会犯错' },
    normal: { hint: '往前想四步' },
    hard: { hint: '往前想六步' },
    '2p': { label: '双人', hint: '两人轮流使用同一设备' },
  },
};

export default zh;
