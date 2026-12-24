import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '红心大战',
  description: '四人吃墩牌戏，对手是电脑，要躲开红心和黑桃 Q。分数最低者胜。',
  controls: { touch: '点三张牌传出，然后点牌出牌', keyboard: '方向键选牌，空格选择或出牌，上键传牌' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '轻松的电脑玩家' },
    normal: { hint: '出牌合理' },
    hard: { hint: '传牌和出牌更犀利' },
  },
};

export default zh;
