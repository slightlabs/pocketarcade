import type { IqSpec, TrialEnv } from '../shared/iq/engine';
import { tasks, type Mark, type Task } from '../shared/iq/kids';
import { W, type Ui } from '../shared/iq/ui';
import { pickStrings } from '../shared/i18n';
import { makeJob, unit } from './logic';
import { STRINGS } from './strings';

/** Where things are: the ruler, the upright scales, and the dial. */
const RX = 30;
const RW = 300;
const RY = 320;
const TOP = 140;
const FOOT = 420;
const DX = W / 2;
const DY = 300;
const DR = 112;

function job(env: TrialEnv, i: number, mark: Mark): Task {
  const S = pickStrings(STRINGS, env.locale);
  const j = makeJob(env.rng, env.level, i);
  /** Where the marker is on the scale. */
  let at = j.from;
  let held = false;
  let told = false;

  const set = (v: number) => {
    const to = Math.max(j.from, Math.min(j.max, Math.round(v / j.step) * j.step));
    if (to !== at) env.beep(300 + (to / j.max) * 400, 20);
    at = to;
  };
  const angle = (v: number) => -Math.PI * 1.25 + (v / j.max) * Math.PI * 1.5;
  /** The amount a finger points at. */
  const read = (x: number, y: number): number => {
    if (j.tool === 'ribbon') return ((x - RX) / RW) * j.max;
    if (j.tool !== 'scales') return ((FOOT - y) / (FOOT - TOP)) * j.max;
    let a = Math.atan2(y - DY, x - DX) + Math.PI * 1.25;
    if (a > Math.PI * 1.85) a -= Math.PI * 2;
    return Math.max(0, Math.min(j.max, (a / (Math.PI * 1.5)) * j.max));
  };
  const done = () => {
    const got = at - j.from;
    if (got === j.ask) mark(true);
    else mark(false, got < j.ask ? S.more : S.less);
  };
  const marks = (f: (v: number, big: boolean) => void) => {
    for (let k = 0; k * j.tick <= j.max + 1e-9; k++) f(k * j.tick, (k * j.tick) % j.label === 0);
  };

  const draw: Record<typeof j.tool, (ui: Ui) => void> = {
    ribbon(ui) {
      const { g } = ui;
      const px = (v: number) => RX + (v / j.max) * RW;
      ui.box(RX - 16, RY, RW + 32, 64, 6, '#fde68a', '#b45309', 2);
      g.strokeStyle = '#78350f';
      g.lineWidth = 2;
      marks((v, big) => {
        g.beginPath();
        g.moveTo(px(v), RY);
        g.lineTo(px(v), RY + (big ? 24 : 13));
        g.stroke();
        if (big) ui.text(String(v), px(v), RY + 42, j.max >= 1000 ? 10 : 15, '#78350f', 'center', undefined, 800);
      });
      ui.box(px(j.from), RY - 44, Math.max(4, px(at) - px(j.from)), 34, 3, '#ec4899');
      ui.text('✂️', px(at) + 2, RY - 70, 34);
      g.strokeStyle = '#fff';
      g.setLineDash([4, 4]);
      g.beginPath();
      g.moveTo(px(at), RY - 50);
      g.lineTo(px(at), RY);
      g.stroke();
      g.setLineDash([]);
    },
    jug(ui) {
      const { g } = ui;
      const py = (v: number) => FOOT - (v / j.max) * (FOOT - TOP);
      ui.box(100, TOP - 24, 150, FOOT - TOP + 30, 12, 'rgba(255,255,255,0.22)', '#fff', 4);
      g.fillStyle = '#fb923c';
      g.fillRect(103, py(at), 144, FOOT - py(at) + 3);
      g.strokeStyle = '#fff';
      g.lineWidth = 2;
      marks((v, big) => {
        g.beginPath();
        g.moveTo(246, py(v));
        g.lineTo(big ? 216 : 230, py(v));
        g.stroke();
        if (big) ui.text(String(v), 262, py(v), 14, '#fff', 'left', undefined, 800);
      });
      ui.text('◀', 92, py(at), 20, '#fde047');
    },
    heat(ui) {
      const { g } = ui;
      const py = (v: number) => FOOT - (v / j.max) * (FOOT - TOP);
      ui.box(158, TOP - 16, 40, FOOT - TOP + 40, 20, '#fff');
      g.fillStyle = '#dc2626';
      g.beginPath();
      g.arc(178, FOOT + 16, 26, 0, Math.PI * 2);
      g.fill();
      g.fillRect(168, py(at), 20, FOOT - py(at) + 10);
      g.strokeStyle = '#fff';
      g.lineWidth = 2;
      marks((v, big) => {
        g.beginPath();
        g.moveTo(200, py(v));
        g.lineTo(big ? 226 : 213, py(v));
        g.stroke();
        if (big) ui.text(String(v), 232, py(v), 14, '#fff', 'left', undefined, 800);
      });
      ui.text('▶', 142, py(at), 20, '#fde047');
    },
    scales(ui) {
      const { g } = ui;
      ui.box(DX - 80, DY - DR - 48, 160, 16, 8, '#94a3b8');
      const n = Math.min(7, Math.round((at / j.max) * 7) + (at ? 1 : 0));
      for (let k = 0; k < n; k++) ui.text('🍎', DX + (k - (n - 1) / 2) * 21, DY - DR - 60, 22);
      g.fillStyle = '#f8fafc';
      g.beginPath();
      g.arc(DX, DY, DR + 18, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = '#334155';
      g.lineWidth = 2;
      marks((v, big) => {
        const a = angle(v);
        g.beginPath();
        g.moveTo(DX + Math.cos(a) * (DR + 8), DY + Math.sin(a) * (DR + 8));
        g.lineTo(DX + Math.cos(a) * (DR - (big ? 10 : 2)), DY + Math.sin(a) * (DR - (big ? 10 : 2)));
        g.stroke();
        if (big) ui.text(String(v), DX + Math.cos(a) * (DR - 27), DY + Math.sin(a) * (DR - 27), j.max >= 1000 ? 12 : 15, '#1e293b', 'center', undefined, 800);
      });
      const a = angle(at);
      g.strokeStyle = '#dc2626';
      g.lineWidth = 5;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(DX, DY);
      g.lineTo(DX + Math.cos(a) * (DR - 42), DY + Math.sin(a) * (DR - 42));
      g.stroke();
      g.fillStyle = '#1e293b';
      g.beginPath();
      g.arc(DX, DY, 10, 0, Math.PI * 2);
      g.fill();
    },
  };

  return {
    input(a) {
      if (a.type !== 'pointer' || told) return false;
      if (a.phase === 'down') held = a.y > 120 && a.y < 440;
      else if (a.phase === 'up') {
        const was = held;
        held = false;
        return was;
      }
      if (held) set(read(a.x, a.y));
      return held;
    },
    render(ui) {
      ui.text(`${S.ask[j.tool]} ${j.ask} ${unit(j)}`, W / 2, 94, 24, '#fff', 'center', W - 24, 900);
      draw[j.tool](ui);
      ui.btn(12, 488, 70, 54, '−', () => set(at - j.step), { size: 28, off: told });
      ui.btn(W - 82, 488, 70, 54, '+', () => set(at + j.step), { size: 28, off: told });
      ui.btn(92, 488, W - 184, 54, S.done, done, { fill: '#16a34a', size: 20 });
    },
    hint() {
      if (told) return false;
      at = j.from + j.ask;
      told = true;
      return true;
    },
  };
}

export const spec: IqSpec = {
  id: 'measure-up',
  theme: { bg: '#0e7490', panel: '#155e75', accent: '#fde047', ink: '#ecfeff' },
  words: (l) => pickStrings(STRINGS, l),
  kids: true,
  make: (env) => tasks(env, 4, (i, mark) => job(env, i, mark)),
};
