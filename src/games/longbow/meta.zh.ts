import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '长弓手',
  description: '射箭锦标赛生涯。按住拉弓，拖动瞄准，保持静止稳住呼吸，拉满时松手。看旗帜判断风向，给移动靶留提前量。从乡村集市到皇家决赛共八场赛事，每场四轮，对阵三位对手。奖金可买更稳的弓、更好的箭和更长的气息。自动存档。',
  controls: { touch: '按住拉弓，拖动瞄准，松手射箭', keyboard: '按住空格拉弓，方向键瞄准，Q 屏息，松开空格射箭' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '弓更稳，对手更温和' },
    normal: { hint: '公平的比赛' },
    hard: { hint: '晃动更大，对手更强' },
  },
};

export default zh;
