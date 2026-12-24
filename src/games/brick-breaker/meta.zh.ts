import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '打砖块',
  description: '弹起小球，清除五个世界三十关里的每一块砖，从夜空直到钢铁堡垒。硬砖先裂后碎，钢砖永不破碎，炸弹会炸掉邻居。接住道具可获得宽挡板、多球、慢动作、直穿到底的火球或额外生命，每五关奖励一条命。',
  controls: { touch: '拖动移动 · 点击发球', keyboard: '← → 移动 · 空格发球' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '5 条命，挡板更宽，球更慢' },
    normal: { hint: '3 条命' },
    hard: { hint: '2 条命，挡板窄，球更快' },
  },
};

export default zh;
