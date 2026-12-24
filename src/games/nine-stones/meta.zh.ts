import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '九路围棋',
  description: '一步一步学会围棋。从吃掉一颗棋子开始，逐渐学会围地，最后在九路棋盘上挑战会往前计算的电脑。',
  controls: { touch: '点交叉点落子；“停一手”和“悔棋”', keyboard: '方向键移动，空格键按下，Q/E 在按钮间跳转，0 返回关卡' },
  scoreLabel: '分',
};

export default zh;
