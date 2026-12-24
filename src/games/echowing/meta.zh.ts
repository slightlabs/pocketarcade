import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '回声之翼',
  description: '靠声呐让蝙蝠飞出漆黑的洞穴。只有回声扫过时才看得见岩石，所以先发声照亮洞壁片刻，再凭记忆飞行。轻擦洞壁没关系，撞上会失去一颗心。飞蛾在黑暗中发光，吃几只就能补一颗心，但声波会吵醒睡着的猫头鹰，洞顶还会滴水。四个洞穴系统共二十四个洞窟，各有三颗星。自动存档。',
  controls: { touch: '在任意处按住拖动，像摇杆一样飞行；点击发声', keyboard: '方向键飞行，空格发声' },
  scoreLabel: '分',
  choices: {
    easy: { hint: '洞穴更宽，猫头鹰更慢' },
    normal: { hint: '真正的黑暗' },
    hard: { hint: '洞穴狭窄，猫头鹰更快' },
  },
};

export default zh;
