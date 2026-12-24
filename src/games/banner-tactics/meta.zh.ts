import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '战旗战术',
  description: '十二场战斗的战棋战役。指挥骑士、弓手、法师和牧师穿越森林、山丘和河流，升级、招募新兵，直面军阀与余烬巨龙。每步存档。',
  controls: { touch: '点单位，点蓝色格移动，再点红色敌人两次攻击（绿色为治疗）', keyboard: '方向键移动光标，空格选择，0 取消，Q 待机，E 结束回合' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '敌人更弱更少' },
    normal: { hint: '公平对决' },
    hard: { hint: '敌军更强更多' },
  },
};

export default zh;
