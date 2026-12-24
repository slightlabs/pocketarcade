import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '多米诺骨牌',
  description: '把骨牌接到两端，接不上就从牌堆摸牌，抢先出完。先到 100 分者胜。',
  controls: { touch: '点带圈的骨牌；两端都能接时选“左”或“右”；接不上时“摸牌”或“跳过”', keyboard: '方向键选牌，空格出牌，1/2 选择一端，空格摸牌或跳过' },
  scoreLabel: '分',
  variantsLabel: '对手',
  choices: {
    easy: { hint: '能接就出' },
    normal: { hint: '先出点数大的' },
    hard: { hint: '会记住你缺什么并堵你' },
    '2p': { label: '双人', hint: '两人轮流使用同一设备' },
  },
};

export default zh;
