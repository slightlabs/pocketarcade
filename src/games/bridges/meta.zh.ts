import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '数桥',
  description: '用直桥连接所有岛屿：每座岛的桥数等于其数字，两岛之间最多两座，桥不能交叉。',
  controls: { touch: '从一座岛拖向邻岛（或点两者之间）加桥；再来一次为两座，再一次清除', keyboard: '方向键选岛；空格后按方向键加桥；0 提示' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '7×7 海域，约 9 座岛' },
    normal: { hint: '9×9 海域，约 16 座岛' },
    hard: { hint: '11×11 海域，约 21 座岛' },
  },
};

export default zh;
