import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '赶集日',
  description: '十五天，买卖谷物、布料、玻璃和香料。看新闻，低买高卖。',
  controls: { touch: '在每种货物上点“买”和“卖”，再点“下一天”', keyboard: '↑ ↓ 选货物，→ 买，← 卖，5 买满，0 全卖，空格下一天' },
  scoreLabel: '金币',
  choices: {
    easy: { hint: '金币更多，新闻提前 3 天' },
    normal: { hint: '新闻提前 2 天' },
    hard: { hint: '金币更少，新闻提前 1 天，价格波动更大' },
  },
};

export default zh;
