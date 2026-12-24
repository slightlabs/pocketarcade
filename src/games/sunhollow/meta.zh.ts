import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '向阳谷',
  description: '太阳绕着树林转，你来种出一片森林。照到光的树收入更多，高树会遮住邻居，而你和对手种在同一片空地上。',
  controls: { touch: '点空地，再选种植、生长或砍伐；“结束回合”', keyboard: '方向键移动，空格键按下，Q/E 在按钮间跳转，0 返回关卡' },
  scoreLabel: '分',
};

export default zh;
