import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '304 叫牌',
  description: '斯里兰卡的叫分牌戏。叫分、暗藏一张主牌，和搭档一起抓 J 和 9。',
  controls: { touch: '点 − + 设定叫分，再点“叫分”或“不叫”。点牌出牌', keyboard: '← → 设定叫分或选牌，空格叫分或出牌，↓ 不叫' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '谨慎叫分，常常随意出牌' },
    normal: { hint: '稳健叫分，会记大牌' },
    hard: { hint: '叫分更大胆，还能看出谁缺花色' },
  },
};

export default zh;
