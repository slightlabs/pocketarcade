import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '野性羁绊',
  description: '收集生物的冒险。选择第一位伙伴，探索八个地区，用灯笼对战并捕捉野生生物。火、潮、叶、电、岩、风六系共十八个物种，14 级时进化。回合制战斗讲究属性克制、能力提升、灼烧和灵活换人。组建四只队伍，在营地休息，打败每个地区的守护者成为冠军。自动存档。',
  controls: { touch: '点战斗、背包、队伍或逃跑，再选招式或道具；点击继续对话', keyboard: '方向键在按钮间移动，空格选择' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '野生生物和守护者低两级' },
    normal: { hint: '公平的旅程' },
    hard: { hint: '野生生物和守护者高两级' },
  },
};

export default zh;
