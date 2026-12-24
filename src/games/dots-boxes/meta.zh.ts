import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '点格棋',
  description: '轮流连接圆点。围成一格就归你，并可再走一步；格子多者获胜。',
  controls: { touch: '点两点之间画线', keyboard: '方向键选线，空格画线' },
  scoreLabel: '分',
  variantsLabel: '对手',
  choices: {
    easy: { hint: '有时会送格子' },
    normal: { hint: '稳扎稳打，能拿就拿' },
    hard: { hint: '懂得赢下残局的长链' },
    '2p': { label: '双人', hint: '两人轮流使用同一设备' },
  },
};

export default zh;
