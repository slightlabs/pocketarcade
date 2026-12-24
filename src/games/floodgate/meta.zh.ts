import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '泄洪闸',
  description: '在雨季管理一条河上的水坝。看天气预报，提前放水为暴雨腾出空间，放水量不能超过城镇的承受力，还要为夏天存够水。',
  controls: { touch: '按 − 和 + 调节每道闸门，再点“下一天”', keyboard: '方向键移动，空格键按下，Q/E 在按钮间跳转，0 返回关卡' },
  scoreLabel: '分',
};

export default zh;
