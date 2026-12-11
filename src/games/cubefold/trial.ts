import type { IqSpec, Trial, TrialEnv, Verdict } from '../shared/iq/engine';
import { W, type Ui } from '../shared/iq/ui';
import { pickStrings } from '../shared/i18n';
import { dot, fits, fold, makePuzzle, SIDES, starsFor, type Frame, type Mark, type Vec } from './logic';
import { STRINGS } from './strings';

const INK = ['#dc2626', '#db2777', '#2563eb', '#15803d', '#9333ea', '#c2410c'];

/** A symbol in a one-by-one box centred on the origin, upright. All six look different each way up. */
function symbol(g: CanvasRenderingContext2D, s: number): void {
  g.fillStyle = INK[s]!;
  g.beginPath();
  const poly = (...p: number[]) => {
    for (let i = 0; i < p.length; i += 2) g.lineTo(p[i]!, p[i + 1]!);
    g.closePath();
  };
  if (s === 0) poly(0, -0.36, 0.3, 0, 0.12, 0, 0.12, 0.36, -0.12, 0.36, -0.12, 0, -0.3, 0);
  else if (s === 1) {
    g.moveTo(0, 0.34);
    g.bezierCurveTo(-0.5, 0, -0.3, -0.42, 0, -0.14);
    g.bezierCurveTo(0.3, -0.42, 0.5, 0, 0, 0.34);
  } else if (s === 2) poly(0, -0.36, 0.34, -0.02, 0.24, -0.02, 0.24, 0.34, 0.07, 0.34, 0.07, 0.1, -0.07, 0.1, -0.07, 0.34, -0.24, 0.34, -0.24, -0.02, -0.34, -0.02);
  else if (s === 3) {
    poly(0, -0.38, 0.3, 0.18, -0.3, 0.18);
    g.rect(-0.08, 0.18, 0.16, 0.2);
  } else if (s === 4) {
    g.arc(0, -0.02, 0.33, Math.PI, 0);
    g.closePath();
    g.rect(-0.1, -0.02, 0.2, 0.36);
  } else {
    poly(-0.2, -0.36, -0.1, -0.36, -0.1, 0.36, -0.2, 0.36);
    g.moveTo(-0.1, -0.36);
    poly(-0.1, -0.36, 0.32, -0.18, -0.1, 0.02);
  }
  g.fill();
}

const CAM: Vec = [0.577, 0.577, 0.577];
const flat = (v: Vec, k: number): [number, number] => [((v[0] - v[2]) * k) / Math.SQRT2, ((v[0] + v[2] - 2 * v[1]) * k) / Math.sqrt(6)];

/** One paper square in space. */
function square(g: CanvasRenderingContext2D, f: Frame, x: number, y: number, k: number, m: Mark | null): void {
  const c = flat(f.c, k);
  const r = flat(f.r, k);
  const u = flat(f.u, k);
  const out = dot(f.n, CAM) > 0;
  g.save();
  g.transform(r[0], r[1], -u[0], -u[1], x + c[0], y + c[1]);
  // Lit from above and the left.
  const light = 72 + 16 * f.n[1] + 8 * f.n[2];
  g.fillStyle = out ? `hsl(45 80% ${light + 4}%)` : `hsl(40 25% ${light * 0.7}%)`;
  g.fillRect(-0.5, -0.5, 1, 1);
  g.lineWidth = 0.03;
  g.strokeStyle = '#78350f';
  g.strokeRect(-0.5, -0.5, 1, 1);
  if (out && m) {
    g.rotate((m.k * Math.PI) / 2);
    symbol(g, m.s);
  }
  g.restore();
}

function make(env: TrialEnv): Trial {
  const S = pickStrings(STRINGS, env.locale);
  const p = makePuzzle(env.rng, env.level);
  let marks: (Mark | null)[] = [];
  const fixed = new Set(p.net.map((_, i) => i).filter((i) => !p.missing.includes(i)));
  let sel = p.missing[0]!;
  let wrong = 0;
  let note = '';
  let folding = -1;
  let verdict: Verdict | null = null;
  const reset = () => {
    marks = p.marks.map((m, i) => (fixed.has(i) ? m : null));
  };
  reset();

  const cols = Math.max(...p.net.map((q) => q[0])) + 1;
  const rows = Math.max(...p.net.map((q) => q[1])) + 1;
  const u = Math.min(58, 176 / rows, 330 / cols);
  const nx = (W - cols * u) / 2;
  const ny = 248 + (176 - rows * u) / 2;

  const turn = () => {
    const m = marks[sel];
    if (!m || fixed.has(sel)) return;
    marks[sel] = { ...m, k: (m.k + 1) % 4 };
    note = '';
    env.beep(520, 30);
  };
  const place = (s: number) => {
    if (fixed.has(sel)) return;
    // A symbol already on the net moves here.
    marks.forEach((m, i) => {
      if (m?.s === s && !fixed.has(i)) marks[i] = null;
    });
    marks[sel] = { s, k: 0 };
    note = '';
    env.beep(420, 40);
  };
  const check = () => {
    if (marks.some((m) => !m)) {
      note = S.fill;
      return;
    }
    if (fits(p, marks as Mark[])) {
      folding = 0;
      return;
    }
    wrong++;
    note = S.no;
    env.beep(180, 160);
    if (wrong >= 3) {
      marks = [...p.marks];
      verdict = { stars: 0, why: S.lost };
    }
  };
  const view = (ui: Ui, m: Mark[], x: number, label: string) => {
    ui.text(label, x, 64, 12, '#99f6e4');
    SIDES.forEach((f, i) => square(ui.g, { ...f, c: [f.n[0] / 2, f.n[1] / 2, f.n[2] / 2] }, x, 154, 62, m[i]!));
  };

  return {
    update(dt) {
      if (folding < 0 || verdict) return;
      folding += dt / (env.reducedMotion ? 0.2 : 1.6);
      if (folding >= 1.4) verdict = { stars: starsFor(wrong), why: S.why };
    },
    render(ui) {
      const { g } = ui;
      const two = p.views.length > 1;
      view(ui, p.views[0]!, two ? W * 0.27 : W / 2, two ? S.front : '');
      if (two) view(ui, p.views[1]!, W * 0.73, S.back);
      if (folding >= 0) {
        const t = Math.min(1, folding);
        const frames = fold(p.net, (t * t * (3 - 2 * t) * Math.PI) / 2);
        const mid = [0, 1, 2].map((k) => frames.reduce((a, f) => a + f.c[k]!, 0) / 6) as Vec;
        frames
          .map((f, i) => ({ f: { ...f, c: [f.c[0] - mid[0], f.c[1] - mid[1], f.c[2] - mid[2]] as Vec }, i }))
          .sort((a, b) => dot(a.f.c, CAM) - dot(b.f.c, CAM))
          .forEach(({ f, i }) => square(g, f, W / 2, 390, 64, marks[i]!));
        return;
      }
      p.net.forEach(([cx, cy], i) => {
        const x = nx + cx * u;
        const y = ny + cy * u;
        const m = marks[i];
        const mine = !fixed.has(i);
        g.fillStyle = mine ? (m ? '#fef9c3' : '#99f6e4') : '#fde68a';
        g.fillRect(x, y, u, u);
        g.strokeStyle = '#78350f';
        g.lineWidth = 1.5;
        g.strokeRect(x, y, u, u);
        if (m) {
          g.save();
          g.translate(x + u / 2, y + u / 2);
          g.scale(u, u);
          g.rotate((m.k * Math.PI) / 2);
          symbol(g, m.s);
          g.restore();
        } else ui.text('?', x + u / 2, y + u / 2, 22, '#0f766e');
        if (mine && i === sel) ui.box(x + 2, y + 2, u - 4, u - 4, 4, undefined, '#0d9488', 4);
        if (mine) ui.hot(x, y, u, u, () => (i === sel ? turn() : (sel = i)));
      });
      const tray = p.missing.map((i) => p.marks[i]!.s).sort();
      const tw = Math.min(84, (W - 20) / tray.length);
      const tx = (W - tw * tray.length) / 2;
      tray.forEach((s, j) => {
        const x = tx + j * tw;
        const used = marks.some((m) => m?.s === s);
        g.globalAlpha = used ? 0.4 : 1;
        ui.box(x + 4, 438, tw - 8, 64, 12, '#fef9c3');
        g.save();
        g.translate(x + tw / 2, 470);
        g.scale(52, 52);
        symbol(g, s);
        g.restore();
        g.globalAlpha = 1;
        ui.hot(x + 4, 438, tw - 8, 64, () => place(s), { key: j + 1 });
      });
      ui.text(note || S.left(3 - wrong), W / 2, 517, 12, note ? '#fca5a5' : '#99f6e4');
      ui.btn(12, 532, 130, 48, S.turn, turn, { off: !marks[sel] || fixed.has(sel), size: 16 });
      ui.btn(152, 532, W - 164, 48, S.check, check, { fill: '#2dd4bf', ink: '#042f2e', size: 16 });
    },
    restart: reset,
    hint() {
      const i = p.missing.find((q) => !fixed.has(q) && (marks[q]?.s !== p.marks[q]!.s || marks[q]?.k !== p.marks[q]!.k));
      if (i === undefined || folding >= 0) return false;
      marks.forEach((m, q) => {
        if (m?.s === p.marks[i]!.s) marks[q] = null;
      });
      marks[i] = p.marks[i]!;
      fixed.add(i);
      sel = p.missing.find((q) => !fixed.has(q)) ?? sel;
      return true;
    },
    result: () => verdict,
  };
}

export const spec: IqSpec = {
  id: 'cubefold',
  theme: { bg: '#0f3d3e', panel: '#155e5f', accent: '#5eead4', ink: '#ecfeff' },
  words: (l) => pickStrings(STRINGS, l),
  make,
  backdrop(g) {
    // A cutting mat.
    g.strokeStyle = 'rgba(153,246,228,0.08)';
    g.lineWidth = 1;
    for (let i = 0; i < 33; i++) {
      g.beginPath();
      g.moveTo(0, i * 20);
      g.lineTo(W, i * 20);
      g.moveTo(i * 20, 0);
      g.lineTo(i * 20, 640);
      g.stroke();
    }
  },
};
