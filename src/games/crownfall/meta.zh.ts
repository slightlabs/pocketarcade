import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '王冠陨落',
  description: '六边形岛屿征服战，共八座岛。土地产金，士兵耗费军饷。招募民兵，合并成长矛兵、骑士和勇士，修建塔楼，夺取都城击溃对手家族。每回合存档。',
  controls: { touch: '点士兵，再点高亮格；点“招募”或“塔楼”后点自己的土地；完成后“结束回合”', keyboard: '方向键移动光标，空格选择，1 招募，2 塔楼，3 结束回合' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '对手更弱，金币更多' },
    normal: { hint: '完整战役' },
    hard: { hint: '对手更富更凶' },
  },
};

export default zh;
