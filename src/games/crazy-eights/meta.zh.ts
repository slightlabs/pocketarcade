import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '疯狂八点',
  description: '跟花色或点数，抢先出完手牌；8 是万能牌。你对两位电脑玩家，先到 100 分。',
  controls: { touch: '点牌出牌；出不了就点牌堆摸牌', keyboard: '方向键选牌，空格出牌，下键摸牌' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '轻松的电脑玩家' },
    normal: { hint: '出牌合理' },
    hard: { hint: '会记住你缺什么' },
  },
};

export default zh;
