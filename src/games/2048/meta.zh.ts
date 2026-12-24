import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '2048',
  description: '经典数字谜题。滑动棋盘，合并相同的方块，拼出 2048。棋盘越大，分数越高。',
  controls: { touch: '滑动或用方向按钮 · 点“撤销”退回一步', keyboard: '方向键或 WASD · 退格或 0 撤销' },
  scoreLabel: '分',
  variantsLabel: '棋盘',
  choices: {
    '4': { label: '4×4', hint: '经典棋盘' },
    '5': { label: '5×5', hint: '更多规划空间' },
    '6': { label: '6×6', hint: '大棋盘，更高分' },
  },
};

export default zh;
