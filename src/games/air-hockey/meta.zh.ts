import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '桌上冰球',
  description: '滑动击球器，借边墙反弹，攻破守门员。先得七分者胜；两人可共用一块屏幕。',
  controls: { touch: '在自己半场拖动击球器（双人：各据一端）', keyboard: '方向键移动击球器' },
  scoreLabel: '分',
  variantsLabel: '对手',
  choices: {
    easy: { hint: '速度慢，直来直去' },
    normal: { hint: '会打空档' },
    hard: { hint: '速度快，会预判并借墙反弹' },
    '2p': { label: '双人', hint: '两人轮流使用同一设备' },
  },
};

export default zh;
