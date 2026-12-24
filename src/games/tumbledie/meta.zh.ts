import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '滚骰子',
  description: '在棋盘上滚动骰子，让每个目标格上朝上的都是正确的点数。先想好再动。三十关加无尽模式。',
  controls: { touch: '点骰子旁边的格子', keyboard: '方向键滚动' },
  scoreLabel: '分',
};

export default zh;
