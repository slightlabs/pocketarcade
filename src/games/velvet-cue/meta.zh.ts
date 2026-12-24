import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '丝绒球杆',
  description: '黑八台球，挑战七位越来越准的对手。每场三局两胜，真实物理与犯规规则。每次击球后存档。',
  controls: { touch: '在台面拖动瞄准，滑动力度条后松手击球；自由球时拖动母球', keyboard: '左/右瞄准，上/下力度，空格击球' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '对手失误更多' },
    normal: { hint: '完整挑战' },
    hard: { hint: '对手极少失误' },
  },
};

export default zh;
