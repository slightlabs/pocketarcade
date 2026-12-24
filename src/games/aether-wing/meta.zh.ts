import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '以太之翼',
  description: '五关纵版射击，从珊瑚海到星落边缘，每关都有弹幕首领。强化火力、连锁勋章、投放炸弹，每关后选择一项升级。每关存档。',
  controls: { touch: '在任意处拖动飞行；自动开火；点“炸弹”清屏', keyboard: '方向键飞行，空格投弹' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '子弹更慢，多一架飞机' },
    normal: { hint: '完整弹幕' },
    hard: { hint: '更快更密的火力' },
  },
};

export default zh;
