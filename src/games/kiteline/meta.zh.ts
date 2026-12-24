import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '风筝线',
  description: '用真实物理的风筝线放飞十二个有风的日子。风筝靠风的升力和阻力飞行，你要做的是控线：风弱时下拉收线增速，按住不动锁住线轴，阵风快要扯断线时松手放线。左右拖动让风筝穿过彩带，天上还有飞鸟。每天两分钟，从平静的草地到风暴前线。自动存档。',
  controls: { touch: '按住锁线，下拉收线，左右拖动转向；松手放线', keyboard: '下键或空格收线，上键锁线，左右键转向；松开放线' },
  scoreLabel: '分',
};

export default zh;
