import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '底线之王',
  description: '网球巡回赛生涯。球员会自动跑向球；你在圆环收拢时挥拍，左右滑动瞄准，上滑加力，下滑放小球。抛球后松手发球。硬地、红土、草地和室内八项赛事，每项三轮，对手越来越快、越来越稳。赢奖金，训练速度、力量、控制和发球，攀登世界排名。自动存档。',
  controls: { touch: '按下再松开挥拍（或抛球发球）；按住时滑动瞄准', keyboard: '按住再松开空格挥拍或发球；方向键瞄准（上加力，下小球）' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '对手更温和' },
    normal: { hint: '公平的巡回赛' },
    hard: { hint: '对手更强' },
  },
};

export default zh;
