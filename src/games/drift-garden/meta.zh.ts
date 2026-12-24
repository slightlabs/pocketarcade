import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '漂流花园',
  description: '每日滑动谜题：每次滑动都会移动所有种子。把每颗种子送进对应的花盆。',
  controls: { touch: '滑动或用方向按钮 · 花园下方有撤销和重来', keyboard: '方向键或 WASD · 0 或退格撤销' },
  scoreLabel: '分',
};

export default zh;
