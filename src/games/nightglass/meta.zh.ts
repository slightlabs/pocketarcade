import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '夜光窃影',
  description: '回合制潜行盗宝，穿越博物馆、庄园和金库的二十四层。你每走一步，守卫巡逻、摄像头扫动：看清他们的灯光，拿走所有宝石，悄悄离开。可随意撤销，低于标准步数得三星。',
  controls: { touch: '滑动或点格子走一步；下方有方向键、等待、撤销和重来', keyboard: '方向键走步，空格等待，Q 撤销，E 重来' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '守卫更少，手电更短' },
    normal: { hint: '完整夜班' },
    hard: { hint: '守卫更多，视野更远' },
  },
};

export default zh;
