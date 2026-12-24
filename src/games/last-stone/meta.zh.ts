import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '最后一石',
  description: '轮流取石子，取走最后一颗的人获胜。电脑从不失误，但你的开局总有必胜之法。三十关加无尽模式。',
  controls: { touch: '点石子选择数量，再点“拿走”', keyboard: '方向键移动，空格按下' },
  scoreLabel: '分',
};

export default zh;
