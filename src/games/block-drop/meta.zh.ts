import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '俄罗斯方块',
  description: '经典落块游戏。堆叠方块、消除整行，在越来越快的下落中坚持下去。',
  controls: { touch: '滑动移动，上滑旋转，点击直落 · 点“暂存”留下一块', keyboard: '← → 移动，↑ 旋转，↓ 加速，空格直落，Q 暂存，E 反向旋转' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '下落更慢，思考更久' },
    normal: { hint: '经典速度' },
    hard: { hint: '方块落得更快' },
  },
};

export default zh;
