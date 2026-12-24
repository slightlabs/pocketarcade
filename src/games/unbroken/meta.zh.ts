import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '一笔画',
  description: '一笔画完整个图形，不抬手也不重复走线。之后还会出现单行线和必须画两次的线。三十关加无尽模式。',
  controls: { touch: '在圆点间拖动或点击', keyboard: '方向键移动，空格画线' },
  scoreLabel: '分',
};

export default zh;
