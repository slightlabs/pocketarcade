import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '天际线',
  description: '建一座城市，每行每列的高楼高度都不相同。边缘的数字表示从那里能看到几座楼，因为高楼会挡住矮楼。三十关加无尽模式。',
  controls: { touch: '点格子，再点数字', keyboard: '方向键移动，空格选择，1–6 设置高度' },
  scoreLabel: '分',
};

export default zh;
