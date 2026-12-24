import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '深海之灯',
  description: '驾驶带灯的潜艇进入巨大的海底洞穴。收集贝壳、珍珠、黄金和宝石，躲开发光的水母和鳗鱼，在氧气耗尽前上浮。在码头升级，潜得更深，找回五件失落的遗物。边玩边存档。',
  controls: { touch: '在任意处拖动，像摇杆一样操控；在码头点按钮升级和下潜', keyboard: '方向键操控；在码头用方向键选择、空格确认' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '氧气更多，生物更温和' },
    normal: { hint: '完整远征' },
    hard: { hint: '氧气更少，生物更凶猛' },
  },
};

export default zh;
