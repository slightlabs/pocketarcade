import type { MetaText } from '../../registry/kit';

/** Chinese text for this game's card and start screen; loaded only when Chinese is in use. */
const zh: MetaText = {
  title: '险峰攀登',
  description: '一层一层攀上 800 米高的尖峰，穿过山麓、冰洞、暴风山脊和余烬之冠。躲开尖刺、蝙蝠和火口，驾驭风势，点燃营火保存进度；用宝石换取二段跳、冲刺、滑翔和更多红心。',
  controls: { touch: '◀ ▶ 移动，“跳跃”跳起（按住跳更高或滑翔），获得后可用“冲刺”', keyboard: '方向键移动，上键或空格跳跃，下键冲刺，E 打开营火商人' },
  scoreLabel: '分',
  padAction: '跳跃',
  padAction2: '冲刺',
  choices: {
    easy: { hint: '岩台更宽，危险更少' },
    normal: { hint: '实打实的攀登' },
    hard: { hint: '岩台更窄，危险更多' },
  },
};

export default zh;
