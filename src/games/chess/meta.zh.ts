import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '国际象棋',
  description: '完整规则：王车易位、吃过路兵、升变、将死和所有和棋规则。对战电脑或朋友。',
  controls: { touch: '点棋子，再点高亮格', keyboard: '方向键移动，空格选棋子和落点，0 取消，1–4 选择升变' },
  scoreLabel: '分',
  variantsLabel: '对手',
  choices: {
    easy: { hint: '初学者' },
    normal: { hint: '往前看两步' },
    hard: { hint: '往前看三步，外加吃子变化' },
    '2p': { label: '双人', hint: '两人轮流使用同一设备' },
  },
};

export default zh;
