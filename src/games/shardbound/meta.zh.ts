import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '碎晶之缚',
  description: '三消冒险：交换宝石来攻击、防御、治疗，并充能炽热的“烈焰”，闯过二十四场战斗和三个首领。升级、逛商人、斩杀余烬巨龙。边玩边存档。',
  controls: { touch: '把宝石拖到相邻位置，或点两颗相邻宝石交换；“烈焰”发光时点它', keyboard: '方向键移动，空格选宝石后用方向键交换，E 施放烈焰' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '怪物更弱' },
    normal: { hint: '完整征程' },
    hard: { hint: '怪物更强' },
  },
};

export default zh;
