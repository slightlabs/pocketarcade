import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '二十一点',
  description: '不超过 21 点，赢过庄家。从 100 个筹码开始，看最后剩多少；提示会教你基本策略。',
  controls: { touch: '点筹码下注，再点“发牌”；要牌、停牌、加倍或分牌', keyboard: '方向键和空格选择；1 要牌，2 停牌，3 加倍，4 分牌，上键提示' },
  scoreLabel: '筹码',
  variantsLabel: '场次',
  choices: {
    '10': { label: '10 手', hint: '小玩一会儿' },
    '25': { label: '25 手', hint: '玩个尽兴' },
  },
};

export default zh;
