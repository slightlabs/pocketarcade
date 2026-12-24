import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '椋鸟迁徙',
  description: '带领一群椋鸟向北迁徙，共十二段旅程。每只鸟都与邻居结伴并跟随你的手指，整片鸟群如同一体般盘旋伸展。保持紧密：鹰会抓走掉队的鸟，但冲进密集鸟群的鹰会迷糊而放弃。带鸟群穿过树线和电塔的缝隙，躲开风暴中的闪电，掠过落单的椋鸟把它们收入队伍。鸟群会延续到下一段，直到回巢。每段后存档。',
  controls: { touch: '拖动带领鸟群', keyboard: '方向键移动引领点' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '鹰更少，缝隙更宽' },
    normal: { hint: '真实的迁徙' },
    hard: { hint: '鹰多，缝隙窄' },
  },
};

export default zh;
