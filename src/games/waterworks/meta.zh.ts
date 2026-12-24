import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '接水管',
  description: '旋转水管，让水从水泵流到每个水龙头，不能漏水。挑战三十张水管图集，从花园水龙头到有空缺的城市水网，接近标准步数可得星；也可玩每日棋盘或随机一局。',
  controls: { touch: '点水管顺时针旋转', keyboard: '方向键移动，空格旋转，1 提示' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '5×5 棋盘' },
    normal: { hint: '7×7 棋盘' },
    hard: { hint: '9×9 棋盘' },
  },
};

export default zh;
