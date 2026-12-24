import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '铁谷铁路',
  description: '在三个地区建设货运铁路。翻山跨河铺轨，在农场、森林和矿山旁建站，开火车去工厂，再赶在期限前把面粉、木板和钢材运到城镇。边玩边存档。',
  controls: { touch: '选工具，拖动铺轨或点击建站；点两座车站开通列车', keyboard: '方向键移动光标，空格建造（再按空格结束铺轨），1–4 或 Q/E 选工具，5 变速' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '资金更多，目标更小' },
    normal: { hint: '完整战役' },
    hard: { hint: '预算紧张，目标更大' },
  },
};

export default zh;
