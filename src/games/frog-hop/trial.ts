import type { IqSpec, TrialEnv } from '../shared/iq/engine';
import { tasks, type Mark, type Task } from '../shared/iq/kids';
import { W } from '../shared/iq/ui';
import { pickStrings } from '../shared/i18n';
import { makePuzzle, solve } from './logic';
import { STRINGS } from './strings';

const LINE = 300;

function hop(env: TrialEnv, mark: Mark): Task {
  const S = pickStrings(STRINGS, env.locale);
  const p = makePuzzle(env.rng, env.level);
  let at = p.from;
  let path = [p.from];
  let anim = { from: at, t: 1 };
  let done = false;
  /** The part of the line in view. */
  const all = [p.from, p.to, ...p.crocs];
  const pad = Math.max(3, p.max * 0.02, (Math.max(...all) - Math.min(...all)) * 0.12);
  let view: [number, number] = [0, p.max];
  const frame = () => {
    const list = [...all, ...path];
    const lo = Math.max(0, Math.min(...list) - pad);
    const hi = Math.min(p.max, Math.max(...list) + pad);
    view = p.max <= 20 ? [0, 20] : [lo, hi];
  };
  frame();
  const px = (n: number) => 26 + ((n - view[0]) / (view[1] - view[0])) * (W - 52);

  const go = (by: number) => {
    if (done || anim.t < 1) return;
    const to = at + by;
    if (to < 0 || to > p.max) return mark(false, S.off);
    if (p.crocs.includes(to)) return mark(false, S.croc);
    anim = { from: at, t: env.reducedMotion ? 1 : 0 };
    at = to;
    path.push(at);
    frame();
    env.beep(300 + Math.min(500, path.length * 40), 60);
    if (at !== p.to) return;
    done = true;
    const long = path.length - 1 > p.par;
    mark(true, long ? S.long(p.par) : undefined, long);
  };

  return {
    update(dt) {
      anim.t = Math.min(1, anim.t + dt * 3);
    },
    render(ui) {
      const { g } = ui;
      ui.text(S.hops(path.length - 1, p.par), W / 2, 88, 16, '#ecfccb', 'center', undefined, 800);
      ui.text(`🐸 ${at}   ➜   🪰 ${p.to}`, W / 2, 128, 28, '#fff', 'center', W - 30, 900);
      g.fillStyle = '#0e7490';
      g.fillRect(0, LINE - 10, W, 120);
      g.fillStyle = 'rgba(255,255,255,0.12)';
      for (let i = 0; i < 6; i++) g.fillRect((i * 77 + ui.time * 8) % (W + 60) - 60, LINE + 50 + (i % 3) * 18, 44, 3);
      // The line and its marks.
      g.strokeStyle = '#fff';
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(12, LINE);
      g.lineTo(W - 12, LINE);
      g.stroke();
      const span = view[1] - view[0];
      const step = [1, 5, 10, 20, 50, 100, 200].find((s) => span / s <= 11) ?? 200;
      const small = step === 1 || step === 5 ? 1 : span / step > 5 ? step / 5 : step / 10;
      g.lineWidth = 2;
      for (let n = Math.ceil(view[0] / small) * small; n <= view[1]; n += small) {
        const big = n % step === 0;
        g.beginPath();
        g.moveTo(px(n), LINE - (big ? 10 : 4));
        g.lineTo(px(n), LINE + (big ? 10 : 4));
        g.stroke();
        if (big) ui.text(String(n), px(n), LINE + 24, 13, '#cffafe');
      }
      // The hops so far.
      const arc = (a: number, b: number, dash: boolean) => {
        const w = Math.abs(px(b) - px(a));
        const h = Math.min(90, 18 + w * 0.5);
        g.strokeStyle = b > a ? '#bef264' : '#fca5a5';
        g.lineWidth = 3;
        g.setLineDash(dash ? [5, 5] : []);
        g.beginPath();
        g.moveTo(px(a), LINE - 8);
        g.quadraticCurveTo((px(a) + px(b)) / 2, LINE - 8 - h * 2, px(b), LINE - 8);
        g.stroke();
        g.setLineDash([]);
      };
      for (let i = 1; i < path.length; i++) arc(path[i - 1]!, path[i]!, i < path.length - 1);
      for (const c of p.crocs) {
        ui.text('🐊', px(c), LINE - 18, 24);
        ui.text(String(c), px(c), LINE + 44, 13, '#fca5a5', 'center', undefined, 800);
      }
      ui.text('🪰', px(p.to), LINE - 24 + Math.sin(ui.time * 4) * 3, 22);
      ui.text(String(p.to), px(p.to), LINE + 44, 15, '#fde047', 'center', undefined, 900);
      const t = anim.t;
      const fx = px(anim.from) + (px(at) - px(anim.from)) * t;
      ui.text('🐸', fx, LINE - 18 - Math.sin(t * Math.PI) * Math.min(90, 18 + Math.abs(px(at) - px(anim.from)) * 0.5), 30);
      const n = p.hops.length;
      const bw = Math.min(104, (W - 16) / Math.min(n, 4) - 6);
      p.hops.forEach((h, i) => {
        const row = n > 4 && i >= 3 ? 1 : 0;
        const inRow = n > 4 ? (row ? n - 3 : 3) : n;
        const k = n > 4 && row ? i - 3 : i;
        const x = W / 2 + (k - (inRow - 1) / 2) * (bw + 6) - bw / 2;
        ui.btn(x, 430 + row * 60 + (n > 4 ? 0 : 20), bw, 54, h > 0 ? `+${h}` : `−${-h}`, () => go(h), { fill: h > 0 ? '#65a30d' : '#be123c', size: 22 });
      });
    },
    restart() {
      if (done) return;
      at = p.from;
      path = [at];
      anim = { from: at, t: 1 };
      frame();
    },
    hint() {
      const h = solve(p, at)?.[0];
      if (h === undefined || done || anim.t < 1) return false;
      go(h);
      return true;
    },
  };
}

export const spec: IqSpec = {
  id: 'frog-hop',
  theme: { bg: '#166534', panel: '#15803d', accent: '#bef264', ink: '#f7fee7' },
  words: (l) => pickStrings(STRINGS, l),
  kids: true,
  make: (env) => tasks(env, 3, (_, mark) => hop(env, mark)),
  backdrop(g) {
    const s = g.createLinearGradient(0, 0, 0, 400);
    s.addColorStop(0, '#0e7490');
    s.addColorStop(1, '#166534');
    g.fillStyle = s;
    g.fillRect(0, 0, W, 400);
  },
};
