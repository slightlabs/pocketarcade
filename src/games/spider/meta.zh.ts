import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '蜘蛛纸牌',
  description: '两副牌的接龙：在十列中把同一花色从 K 排到 A，全部收走。',
  controls: { touch: '点一张或一串牌移动，或拖动它；点牌堆发十张', keyboard: '方向键选列，空格移动，下键发牌，上键撤销' },
  scoreLabel: '分',
  variantsLabel: '花色',
  choices: {
    '1': { label: '1 种花色', hint: '全是黑桃：轻松入门' },
    '2': { label: '2 种花色', hint: '黑桃和红桃' },
    '4': { label: '4 种花色', hint: '真正的挑战' },
  },
};

export default zh;
