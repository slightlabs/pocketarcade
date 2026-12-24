import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '深海信号',
  description: '猎捕你永远看不见的潜艇。每次声呐回应——近、远或没有——都能排除一片海域；用两艘舰的回应交叉定位，在目标溜走或开火前将它逼入绝境。',
  controls: { touch: '点舰船，点格子航行，再选监听或深水炸弹；“结束回合”', keyboard: '方向键移动，空格键按下，Q/E 在按钮间跳转，0 返回关卡' },
  scoreLabel: '分',
};

export default zh;
