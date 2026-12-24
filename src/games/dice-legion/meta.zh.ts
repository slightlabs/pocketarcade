import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '骰子军团',
  description: '用一把把骰子征服六边形国度。看清胜率，挑准少数几次进攻，把领土连成一片赢得更多骰子，并调往下一次攻击将落下的地方。',
  controls: { touch: '点自己的领土，再点相邻领土进攻；“集结”；“结束回合”', keyboard: '方向键移动，空格键按下，Q/E 在按钮间跳转，0 返回关卡' },
  scoreLabel: '分',
};

export default zh;
