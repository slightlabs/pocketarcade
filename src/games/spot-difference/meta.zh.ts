import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '找不同',
  description: '两张图片，几处变化。点出下图中所有不同的地方。图画漫步共十二个场景，从草地、海滩到夜空和雪山，有些东西还会移位或倒过来。又快又准可得星，也可快速玩一局。',
  controls: { touch: '在任意一张图上点不同之处', keyboard: '方向键在物体间切换，空格选择，1 提示' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '3 处不同' },
    normal: { hint: '5 处不同' },
    hard: { hint: '7 处不同' },
  },
};

export default zh;
