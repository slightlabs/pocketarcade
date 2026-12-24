import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '守灯人',
  description: '守护灯塔度过雾夜，把船带回家。拖动转动光束：被照到的船能看见礁石并驶向港口，光离开后船长还会记得几秒。留在黑暗里的船会漂流减速，礁石在光束扫过前也看不见。点灯塔可在宽光束和远距聚光之间切换。十五个夜晚，雾、风和雷暴越来越强，各有三颗星。自动存档。',
  controls: { touch: '拖动转动光束；点灯塔聚光', keyboard: '左/右转动光束，空格或上/下切换宽光与聚光' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '海面更平静' },
    normal: { hint: '守灯人的一夜' },
    hard: { hint: '风高浪急' },
  },
};

export default zh;
