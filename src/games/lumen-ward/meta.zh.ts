import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '光明守护',
  description: '建塔来塑造迷宫，守住灯笼二十波，不让暗影靠近。',
  controls: { touch: '选一座塔，再点棋盘建造。点塔可升级或出售', keyboard: '方向键移动，1–4 建造，5 升级，0 出售，空格开始下一波或变速' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '生命和金币更多' },
    normal: { hint: '公平对决' },
    hard: { hint: '暗影更强，生命更少' },
  },
};

export default zh;
