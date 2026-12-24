import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '宝石矿场',
  description: '滑动棋盘，让相同的宝石融合。石头会掉进来：在旁边融合宝石就能砸碎它。',
  controls: { touch: '滑动或用方向按钮', keyboard: '方向键或 WASD' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '每 12 步一块石头，一击即碎' },
    normal: { hint: '每 9 步一块石头，两击才碎' },
    hard: { hint: '每 6 步一块石头，两击才碎' },
  },
};

export default zh;
