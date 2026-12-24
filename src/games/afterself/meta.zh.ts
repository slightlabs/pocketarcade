import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '昨日的我',
  description: '和自己组队的时间循环谜题。每次循环只有几个回合，用完后时间倒流，过去的你会在身边重演每一步。压力板只有被踩住时门才会开，所以一个你踩着板等待，下一个你穿过去；箱子能永久压住板子；最难的房间里，你得趁过去的自己路过压板的那一回合溜过门。十二间手工设计的房间，可撤销。自动存档。',
  controls: { touch: '滑动移动；房间下方有等待、撤销和倒流按钮', keyboard: '方向键移动，空格等待，Q 或退格撤销，E 倒流' },
  scoreLabel: '分',
};

export default zh;
