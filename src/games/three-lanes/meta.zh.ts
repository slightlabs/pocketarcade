import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '三路对决',
  description: '虚张声势与精打细算的卡牌对决：九张牌、三条路，每轮暗出一张。',
  controls: { touch: '点牌，再点一条路', keyboard: '1–9 选牌，← → 选路，空格出牌' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '出牌随意' },
    normal: { hint: '会权衡选择' },
    hard: { hint: '能看透整手牌' },
  },
};

export default zh;
