import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '恐龙大口咬',
  description: '带着恐龙奔跑、跳跃、撕咬、旋转，穿过森林、悬崖、火山和太空，赢得奖杯。',
  controls: { touch: '按住 ◀ ▶ 奔跑，“跳跃”（按住跳更高），“咬”攻击；空中咬会旋转', keyboard: '← → 奔跑，空格或 ↑ 跳跃，↓ 咬（空中旋转）' },
  scoreLabel: '分',
  padAction: '跳跃',
  padAction2: '咬',
  choices: {
    easy: { hint: '5 条命，怪物更慢' },
    normal: { hint: '3 条命' },
    hard: { hint: '2 条命，怪物更快' },
  },
};

export default zh;
