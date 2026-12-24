import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '石墙棋',
  description: '一场有墙的赛跑。朝对面走一步，或者花一回合砌墙让对手绕远路。共十二张棋盘，有迷宫、关口和稀缺的石料。',
  controls: { touch: '点格子走一步；选墙，点交叉点，再点一次砌墙', keyboard: '方向键移动，空格键按下，Q/E 在按钮间跳转，0 返回关卡' },
  scoreLabel: '分',
};

export default zh;
