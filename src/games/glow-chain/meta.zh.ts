import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '光球连锁',
  description: '成对落下光球，四个同色相连即可消除，并引发连锁。',
  controls: { touch: '拖动移动，点击旋转，下甩落下', keyboard: '← → 移动，↑ 旋转，↓ 加速，空格落下' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '4 种颜色，开局慢' },
    normal: { hint: '4 种颜色' },
    hard: { hint: '5 种颜色，开局快' },
  },
};

export default zh;
