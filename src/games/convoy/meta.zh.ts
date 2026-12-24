import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '护航船队',
  description: '商船径直穿过海盗出没的水域，而每个海盗都会显示自己将攻击哪里。你有三艘护卫舰和一个回合，去推开、挡住、击退危险。',
  controls: { touch: '点护卫舰，点亮起的格子航行，再点带圈的船行动；“结束回合”', keyboard: '方向键移动，空格键按下，Q/E 在按钮间跳转，0 返回关卡' },
  scoreLabel: '分',
};

export default zh;
