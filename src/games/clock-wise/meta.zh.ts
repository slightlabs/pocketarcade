import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '学看钟',
  description: '学会看时间：读钟面，选时间，看看每根指针怎么告诉你答案。“外出的一天”带你经历从起床到睡觉的十二个时刻，既读钟也拨指针，每个时刻都有星星；也可以玩经典测验。',
  controls: { touch: '点四个时间之一', keyboard: '1–4 作答 · 也可用方向键和空格' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '整点、半点，再到一刻' },
    normal: { hint: '刻钟和五分钟；之后是几分钟以后' },
    hard: { hint: '任意分钟，以及几分钟以后' },
  },
};

export default zh;
