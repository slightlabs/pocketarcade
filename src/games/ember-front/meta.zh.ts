import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '余烬前线',
  description: '口袋战棋：四个单位，每回合走一步。在八场战斗中突破敌军防线。',
  controls: { touch: '点单位，点要去的位置，再点敌人攻击', keyboard: '方向键移动光标，空格选择，5 结束回合，0 返回' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '粗心的指挥官' },
    normal: { hint: '会往前想一步' },
    hard: { hint: '会往前想两步' },
  },
};

export default zh;
