import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '浮木岛',
  description: '遇上海难了！收集木头、燧石、纤维和石头，制作斧头、镐和长矛，让营火熬过寒夜，烤螃蟹，造木筏逃生。三座岛，一座比一座严酷。边玩边存档。',
  controls: { touch: '点任意东西走过去收集；底部有“制作”和“进食”', keyboard: '方向键行走，空格收集身边的东西，Q 制作，E 进食' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '夜晚更温和，木筏更小' },
    normal: { hint: '完整航程' },
    hard: { hint: '更饿、更冷、木筏更大' },
  },
};

export default zh;
