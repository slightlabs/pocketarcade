import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '光影剪纸',
  description: '把剪纸放在灯和墙之间，让影子组成图形：房子、猫、火箭、蜗牛。在墙上拖动影子，旋转剪纸，靠近灯影子更大更柔，靠近墙则更小更清晰。仪表显示影子与图案的吻合程度；卡住时可以偷看粉笔轮廓。二十四个图形。自动存档。',
  controls: { touch: '点剪纸，在墙上拖动影子；按钮可旋转，或移近灯、移近墙', keyboard: '1–5 选剪纸，方向键移动，空格旋转，E 靠近灯，Q 靠近墙' },
  scoreLabel: '分',
};

export default zh;
