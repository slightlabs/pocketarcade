import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '贪吃蛇',
  description: '吃东西、变长，别咬到自己的尾巴。经典模式挑战无尽高分；旅程模式穿越二十座围墙花园，每座都有苹果目标和三星标准时间。吃得快能连击，金苹果得高分，浆果让时间变慢。旅程进度自动保存。',
  controls: { touch: '滑动或用方向按钮；点击选择模式', keyboard: '方向键或 WASD；空格选择' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '更慢，且边缘可以穿越' },
    normal: { hint: '越长越快' },
    hard: { hint: '一开始就很快' },
  },
};

export default zh;
