import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '炮轰山巅',
  description: '回合制炮战：在丘陵、台地、雪原和余烬之夜打十二场坦克对决。看风向、炸平地面、购买重弹和集束弹，打败越来越准的对手。每回合存档。',
  controls: { touch: '在任意处向后拖动瞄准并设力度，再点“开火”；◀ ▶ 行驶；点武器切换', keyboard: '左/右瞄准，上/下力度，空格开火，Q/E 换武器，1/2 行驶' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '对手瞄得更差' },
    normal: { hint: '完整战役' },
    hard: { hint: '对手更准更强' },
  },
};

export default zh;
