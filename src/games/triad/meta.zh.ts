import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '三张成组',
  description: '三张牌的每项特征全部相同或全部不同时即成一组。找出桌上所有组，或者配出缺少的那张牌。三十关加无尽模式。',
  controls: { touch: '点三张牌', keyboard: '方向键移动，空格选择' },
  scoreLabel: '分',
};

export default zh;
