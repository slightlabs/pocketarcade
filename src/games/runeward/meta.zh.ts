import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '符文守卫',
  description: '三幕式卡组构筑攀登。选择路线，用卡牌迎战会预告下一步行动的敌人，收集遗物和新卡，挑战三位首领。每次出牌后存档。',
  controls: { touch: '点卡出牌（点敌人瞄准）；完成后“结束回合”；点地图选路线', keyboard: '1–9 出牌，左/右瞄准，空格确认，E 结束回合；其他地方用方向键和空格' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '敌人更弱' },
    normal: { hint: '标准攀登' },
    hard: { hint: '敌人更强' },
  },
};

export default zh;
