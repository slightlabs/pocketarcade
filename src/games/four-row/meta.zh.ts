import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '四子棋',
  description: '投下棋子，抢在对手之前连成四子。一局接一局挑战电脑，或和朋友对战。',
  controls: { touch: '点一列投下棋子', keyboard: '← → 选列，空格投下（或 1–7）' },
  scoreLabel: '分',
  variantsLabel: '对手',
  choices: {
    easy: { hint: '轻松的电脑' },
    normal: { hint: '会往前想几步' },
    hard: { hint: '会往前想六步' },
    '2p': { label: '双人', hint: '两人轮流使用同一设备' },
  },
};

export default zh;
