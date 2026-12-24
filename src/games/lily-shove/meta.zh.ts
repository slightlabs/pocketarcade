import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '推推睡莲',
  description: '帮青蛙把箱子推到睡莲叶上，六章共六十座花园。每关都有解；步数不超过标准即得三星。可随意撤销，进度自动保存。',
  controls: { touch: '滑动来跳和推；点格子走过去；下方有撤销和重来', keyboard: '方向键跳和推，Q 或退格撤销，E 重来，空格开始' },
  scoreLabel: '分',
};

export default zh;
