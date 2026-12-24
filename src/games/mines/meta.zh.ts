import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '扫雷',
  description: '清空雷区而不踩雷，数字告诉你周围有几颗雷。雷区之旅穿越十五片形状各异的雷区（菱形、十字、圆环、爱心），每片三颗心，保住一颗得一颗星；也可扫每日雷区，或玩踩雷即止的经典模式。',
  controls: { touch: '点击挖开，长按插旗（或切换到插旗模式）', keyboard: '方向键移动，空格挖开，0 或退格插旗' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '9×11，12 颗雷' },
    normal: { hint: '10×14，24 颗雷' },
    hard: { hint: '12×17，42 颗雷' },
  },
};

export default zh;
