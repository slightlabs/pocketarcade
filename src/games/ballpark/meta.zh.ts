import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '大概其估算',
  description: '有多少？多长？多重？用眼睛判断，给出一个你有把握的范围。范围越窄分越高，错了就没分。三十关加无尽模式。',
  controls: { touch: '拖动范围两端，再点“锁定”', keyboard: '方向键移动，空格按下' },
  scoreLabel: '分',
};

export default zh;
