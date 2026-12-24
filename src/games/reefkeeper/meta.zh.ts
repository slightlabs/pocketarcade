import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '珊瑚礁守护者',
  description: '让珊瑚礁重获生机。种珊瑚，放入吃海藻的草食者和控制它们的捕食者，看食物链自己达到平衡——或者崩溃。让十二座珊瑚礁熬过风暴、热浪和海星灾害，并记录三十个物种。',
  controls: { touch: '点物种查看它吃什么，再点“添加”；“播放”让日子流逝', keyboard: '方向键和空格键按按钮，1–4 切换列表，E 播放/暂停，Q 速度，0 地图' },
  scoreLabel: '分',
};

export default zh;
