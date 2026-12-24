import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '纸牌接龙',
  description: '经典单人纸牌。把四种花色从 A 排到 K。',
  controls: { touch: '点牌移动，或拖动它。点牌堆抽牌', keyboard: '← → 选牌列，空格移动，↓ 抽牌，↑ 撤销' },
  scoreLabel: '分',
  variantsLabel: '抽牌',
  choices: {
    '1': { label: '抽 1 张', hint: '每次翻一张' },
    '3': { label: '抽 3 张', hint: '每次翻三张：经典挑战' },
  },
};

export default zh;
