import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '蜜蜂摇摆舞',
  description: '读懂蜜蜂的摇摆舞，把采蜜蜂派到花丛。蜂巢上摇摆的方向与正上方的夹角，就是花丛方向与太阳方向的夹角；摇摆得越久，花丛越远。太阳一天中会移动，所以同样的舞到下午就指向别处。在草地上点你认为花丛所在的位置，落点越近，带回的花蜜越多。十天里辅助会逐渐消失：太阳光线、距离圈，阴天时连太阳也看不见，得靠时钟推算。自动存档。',
  controls: { touch: '看舞蹈，再点草地上花丛的位置', keyboard: '方向键移动标记，空格派出采蜜蜂，Q 选择日子' },
  scoreLabel: '分',
};

export default zh;
