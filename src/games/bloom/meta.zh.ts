import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '繁花盛开',
  description: '播下种子，让花园朝你的方向生长。长得比电脑多就赢。',
  controls: { touch: '点泥土预览，再点一次种下', keyboard: '方向键移动，空格种下，0 撤销' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '悠闲的园丁' },
    normal: { hint: '每轮都有计划' },
    hard: { hint: '会多想一轮' },
  },
};

export default zh;
