import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '露莫跳跳',
  description: '奔跑、跳跃、踩踏，穿越五个世界，点亮灯塔。',
  controls: { touch: '按住 ◀ ▶ 奔跑，点“跳跃”（按住跳更高）', keyboard: '← → 奔跑，空格或 ↑ 跳跃（按住跳更高）' },
  scoreLabel: '分',
  padAction: '跳跃',
  choices: {
    easy: { hint: '5 条命，敌人更慢' },
    normal: { hint: '3 条命' },
    hard: { hint: '2 条命，敌人更快' },
  },
};

export default zh;
