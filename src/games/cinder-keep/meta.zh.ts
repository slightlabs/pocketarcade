import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '灰烬城堡',
  description: '守住城堡十个夜晚。夜里与塔楼并肩作战，白天加固城墙、塔楼和英雄。每天黎明存档。',
  controls: { touch: '在任意处拖动移动英雄，他会自动攻击；点“爆发”释放余烬冲击；白天点按钮', keyboard: '方向键移动，空格爆发；白天用方向键选按钮、空格按下' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '敌群更小更弱' },
    normal: { hint: '完整围城' },
    hard: { hint: '敌群更大更强' },
  },
};

export default zh;
