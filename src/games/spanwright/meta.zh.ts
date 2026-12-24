import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '造桥匠',
  description: '用路面、木材和钢材造桥，再让轿车、卡车或公交车通过。梁会按真实物理弯曲和断裂。三个地区二十道沟壑，低于预算可得星。边玩边存档。',
  controls: { touch: '从节点拖动铺梁（或点两个点）；下方选材料；“测试”派车通过', keyboard: '方向键移动光标，空格选取和建造，Q 换材料，E 测试' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '梁更结实' },
    normal: { hint: '标准的梁' },
    hard: { hint: '梁更脆弱' },
  },
};

export default zh;
