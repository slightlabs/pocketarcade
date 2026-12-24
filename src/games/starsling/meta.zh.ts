import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '星际弹弓',
  description: '横跨四个星区的四十道引力弹弓谜题。向后拉再松手抛出探测器，让行星弯折它的轨迹，抵达信标；沿途收齐所有水晶得三星。绕行的卫星、黑洞、小行星带和虫洞会陆续登场。',
  controls: { touch: '在任意处向后拖动再松手发射；飞行中点击可推进', keyboard: '左/右瞄准，上/下力度，空格发射（飞行中推进），E 选关' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '预览更长，信标更大，两次推进' },
    normal: { hint: '公平的飞行' },
    hard: { hint: '预览短，信标小' },
  },
};

export default zh;
