import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '绿茵场边',
  description: '五人制足球赛季：与七家对手俱乐部踢十四场实时比赛。带球、传球、抢断、射门，比赛日之间训练队员，在积分榜上攀升。赛间存档。',
  controls: { touch: '在球场任意处拖动跑动；下方有“传球”（或“抢断”）和“射门”', keyboard: '方向键跑动，空格传球或抢断，E 射门' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '对手更温和' },
    normal: { hint: '公平的联赛' },
    hard: { hint: '对手更强更拼' },
  },
};

export default zh;
