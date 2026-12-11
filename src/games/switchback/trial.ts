import type { IqSpec, Trial, TrialEnv, Verdict } from '../shared/iq/engine';
import { W, type Ui } from '../shared/iq/ui';
import { shuffle } from '../shared/iq/rules';
import { pickStrings } from '../shared/i18n';
import { fair, lost, over, send, start, starsFor } from './logic';
import { STRINGS } from './strings';

const COL = ['#dc2626', '#2563eb', '#ca8a04', '#9333ea'];
const CARGO = ['🍎', '🐑', '🎁', '⚽'];
const FLAG = ['#f8fafc', '#111827', '#22c55e', '#f472b6'];

function make(env: TrialEnv): Trial {
  const S = pickStrings(STRINGS, env.locale);
  let s = start(env.rng, env.level);
  const { tracks, features } = s.b;
  /** What each track's sign shows, for each feature. */
  const sign = [0, 1, 2, 3].map(() => shuffle(env.rng, Array.from({ length: tracks }, (_, i) => i)));
  let last: { wagon: number[]; track: number; ok: boolean; t: number } | null = null;
  let told = -1;
  let verdict: Verdict | null = null;

  const go = (track: number) => {
    if (verdict || (last && last.t < 0.55)) return;
    const was = s;
    const r = send(env.rng, s, track);
    s = r.s;
    last = { wagon: was.wagon, track, ok: r.ok, t: 0 };
    if (s.block !== was.block) told = -1;
    env.beep(r.ok ? 700 : 180, r.ok ? 80 : 160);
    if (over(s)) verdict = { stars: starsFor(s.wrong, s.b), why: S.why(s.wrong, fair(s.b)) };
    else if (lost(s)) verdict = { stars: 0, why: S.lost };
  };

  /** A wagon; its features are given as tracks, or it is a track's own sign. */
  const wagon = (ui: Ui, f: number[], x: number, y: number, k: number) => {
    const { g } = ui;
    const look = (i: number) => sign[i]![f[i]!]!;
    g.save();
    g.translate(x, y);
    g.scale(k, k);
    if (features > 3) {
      g.strokeStyle = '#78716c';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(-34, -26);
      g.lineTo(-34, -58);
      g.stroke();
      g.fillStyle = FLAG[look(3)]!;
      g.beginPath();
      g.moveTo(-34, -58);
      g.lineTo(-8, -49);
      g.lineTo(-34, -40);
      g.fill();
    }
    g.fillStyle = '#1c1917';
    for (const dx of [-28, 28]) {
      g.beginPath();
      g.arc(dx, 30, 11, 0, Math.PI * 2);
      g.fill();
    }
    ui.box(-50, -28, 100, 54, 8, COL[look(0)]!, 'rgba(255,255,255,0.35)', 2);
    const n = features > 2 ? look(2) + 1 : 1;
    const size = n === 1 ? 32 : n === 2 ? 28 : n === 3 ? 22 : 19;
    for (let i = 0; i < n; i++) {
      const two = n === 4;
      ui.text(CARGO[look(1)]!, two ? (i % 2 ? 14 : -14) : (i - (n - 1) / 2) * (size + 5), two ? (i < 2 ? -13 : 12) : 0, size);
    }
    g.restore();
  };

  return {
    update(dt) {
      if (last) last.t += dt;
    },
    render(ui) {
      const { g } = ui;
      ui.text(S.wrong(s.wrong, fair(s.b)), 12, 64, 13, '#fef9c3', 'left');
      ui.text(S.rules(features), W - 12, 64, 12, '#d9f99d', 'right');
      const tw = W / tracks;
      const fork = 264;
      // Tracks.
      g.strokeStyle = '#78716c';
      g.lineWidth = 6;
      for (let i = 0; i < tracks; i++) {
        const x = (i + 0.5) * tw;
        g.beginPath();
        g.moveTo(W / 2, 150);
        g.lineTo(W / 2, fork - 60);
        g.bezierCurveTo(W / 2, fork, x, fork, x, fork + 60);
        g.lineTo(x, 580);
        g.stroke();
      }
      for (let i = 0; i < tracks; i++) {
        const x = (i + 0.5) * tw;
        const lit = last && last.t < 0.9 && last.track === i;
        ui.box(x - tw / 2 + 4, 396, tw - 8, 168, 12, lit ? (last!.ok ? '#15803d' : '#b91c1c') : 'rgba(0,0,0,0.4)', '#d9f99d', 1.5);
        wagon(ui, [i, i, i, i], x, 486, (tw - 22) / 104);
        ui.text(String(i + 1), x, 416, 14, '#d9f99d');
        ui.hot(x - tw / 2 + 4, 396, tw - 8, 168, () => go(i), { key: i + 1 });
      }
      const t = last ? Math.min(1, last.t / 0.5) : 1;
      if (last && t < 1 && !env.reducedMotion) wagon(ui, last.wagon, W / 2 + ((last.track + 0.5) * tw - W / 2) * t, 150 + t * 250, 1 - t * 0.4);
      if (!verdict && (t >= 1 || env.reducedMotion)) wagon(ui, s.wagon, W / 2, 160, 1.3);
      const msg = last && last.t < 0.9 ? (last.ok ? S.yes : S.no) : told >= 0 ? S.told[told]! : S.ask;
      ui.box(W / 2 - 100, 240, 200, 34, 17, '#1a2e05');
      ui.text(msg, W / 2, 257, 15, last && last.t < 0.9 ? (last.ok ? '#86efac' : '#fca5a5') : '#fef9c3', 'center', 190, 800);
      // How far through.
      for (let i = 0; i < s.b.blocks; i++) {
        g.fillStyle = i < s.block ? '#bef264' : 'rgba(255,255,255,0.25)';
        g.fillRect(W / 2 + (i - s.b.blocks / 2) * 22 + 2, 78, 18, 5);
      }
    },
    hint() {
      if (told === s.rule) return false;
      told = s.rule;
      return true;
    },
    result: () => verdict,
  };
}

export const spec: IqSpec = {
  id: 'switchback',
  theme: { bg: '#3a5a15', panel: '#365314', accent: '#bef264', ink: '#f7fee7' },
  words: (l) => pickStrings(STRINGS, l),
  fresh: true,
  make,
};
