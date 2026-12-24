import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '疫情地图',
  description: '疫情在城镇间蔓延。设立诊所、封闭关键道路、开展疫苗接种、资助实验室——钱永远不够同时做完所有事。',
  controls: { touch: '点城镇，再选诊所或接种；点道路上的圆点可封路；“下一天”', keyboard: '方向键移动，空格键按下，Q/E 在按钮间跳转，0 返回关卡' },
  scoreLabel: '分',
};

export default zh;
