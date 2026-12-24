import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '冰封战线',
  description: '一场补给决定胜负的冬季战役。调动步兵、坦克和火炮夺取城镇，让每支部队都连着补给站，再绕到敌后切断他们的补给。',
  controls: { touch: '点部队，点标出的六边格，再点敌人两次；“结束回合”', keyboard: '方向键移动，空格键按下，Q/E 在按钮间跳转，0 返回关卡' },
  scoreLabel: '分',
};

export default zh;
