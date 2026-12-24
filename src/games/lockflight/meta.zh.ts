import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '运河船闸',
  description: '让窄船上下一连串船闸，同时节约用水。打开闸阀，一级水会穿过闸门落下：水库注满下面的船闸，满闸流入下一级，注入满闸的水会从溢流堰白白流走。两侧水位相平时闸门才会开，一座船闸只容一艘船。从顶部水库取的每份水都要计数，所以要让上行和下行的船共用水。二十段船闸，从单闸到连续阶梯，各有精确标准。自动存档。',
  controls: { touch: '点船再点箭头移动；点闸门下的 💧 让水落下', keyboard: '上/下选船，左/右移动，数字键打开对应闸阀，0 撤销，Q 选关' },
  scoreLabel: '分',
};

export default zh;
