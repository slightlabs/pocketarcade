import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '天平代数',
  description: '用图形学代数：观察平衡的天平，算出每个图形的重量。',
  controls: { touch: '点天平下的图形，点它的重量，再点“检查”', keyboard: '← → 选图形 · 1–9 设重量 · 空格检查' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '两三个图形，起点明确' },
    normal: { hint: '三个图形；之后两边都有图形' },
    hard: { hint: '最多四个图形；要比较天平才能解开' },
  },
};

export default zh;
