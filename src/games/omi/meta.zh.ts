import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '欧米牌',
  description: '斯里兰卡的吃墩牌戏。与搭档合作，叫主花色，赢得八墩中的多数。',
  controls: { touch: '点花色叫主，点牌出牌', keyboard: '← → 选牌，空格出牌 · 1–4 叫主' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '轻松的对手' },
    normal: { hint: '会记大牌的玩家' },
    hard: { hint: '会记住谁缺哪门花色的玩家' },
  },
};

export default zh;
