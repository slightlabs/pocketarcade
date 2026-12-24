import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '荆棘之子',
  description: '林地自走棋。购买生物，三只相同的合成更强等级，凑齐族群获得加成，看你的队伍与对手军队打满二十回合。边玩边存档。',
  controls: { touch: '点商店里的生物购买；拖动或点击将生物放上战场；“战斗！”开始', keyboard: '方向键选择，空格执行，Q 刷新商店，E 升级' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '对手更弱，生命更多' },
    normal: { hint: '公平对决' },
    hard: { hint: '对手更强，生命更少' },
  },
};

export default zh;
