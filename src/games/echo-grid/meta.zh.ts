import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '回响方格',
  description: '看路径依次亮起，再凭记忆点出来。每轮多一步。星图模式共十五张，有倒序、镜像和要忽略的红色干扰，失误少可得星；经典模式看你能走多远。',
  controls: { touch: '看清楚，再按相同顺序点方格', keyboard: '方向键移动 · 空格点方格' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '3×3 方格，路径更慢' },
    normal: { hint: '4×4 方格' },
    hard: { hint: '更快，且每三轮有一轮倒序' },
  },
};

export default zh;
