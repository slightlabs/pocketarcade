import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '荆棘夜幕',
  description: '在夜间怪潮中存活十分钟。武器自动开火：你只管走位、捡宝石、升级，组合箭矢、飞刃、新星和闪电，最后对决暗夜领主。金币可购买永久升级并开启新地图。',
  controls: { touch: '在任意处拖动移动；点卡片选择升级', keyboard: '方向键移动；1–3 或方向键加空格选择升级' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '怪潮更弱' },
    normal: { hint: '完整的一夜' },
    hard: { hint: '怪潮更强更快' },
  },
};

export default zh;
