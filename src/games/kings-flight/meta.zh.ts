import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '国王突围',
  description: '一种古老的北欧围攻棋，双方兵力并不对等。先带领国王突围到角落，再换边指挥必须困住他的大军，在三种棋盘上打十二场战斗。',
  controls: { touch: '点棋子，再点它滑向的位置', keyboard: '方向键移动，空格键按下，Q/E 在按钮间跳转，0 返回关卡' },
  scoreLabel: '分',
};

export default zh;
