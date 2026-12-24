import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '双陆棋',
  description: '掷骰子，让十五枚棋子抢先回家，途中击打孤子、筑起障碍。全胜计双倍。',
  controls: { touch: '掷骰，点带圈的棋子，再点圆点（或点托盘移出）；“撤销”和“完成”', keyboard: '方向键选位置，空格选择/移动，1 掷骰或结束回合，0 撤销' },
  scoreLabel: '分',
  variantsLabel: '对手',
  choices: {
    easy: { hint: '会犯错' },
    normal: { hint: '走得合理' },
    hard: { hint: '会权衡每个孤子的风险' },
    '2p': { label: '双人', hint: '两人轮流使用同一设备' },
  },
};

export default zh;
