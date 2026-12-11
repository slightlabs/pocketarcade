import type { IqSpec, Trial, TrialEnv, Verdict } from '../shared/iq/engine';
import { W, type Ui } from '../shared/iq/ui';
import { pickStrings } from '../shared/i18n';
import { ATTRS, EXAM, key, makePuzzle, MAX_TESTS, obeys, SIZES, starsFor, type Attr, type Figure, type Rule, type Token } from './logic';
import { STRINGS } from './strings';

const TINT = ['#38bdf8', '#fb923c', '#a3e635', '#f472b6'];

function drawToken(g: CanvasRenderingContext2D, t: Token, x: number, y: number, r: number): void {
  const col = TINT[t.shape]!;
  const cy = y - r * 0.25;
  const R = r * 0.8;
  g.beginPath();
  if (t.shape === 0) g.arc(x, cy, R, 0, Math.PI * 2);
  else if (t.shape === 2) g.rect(x - R * 0.85, cy - R * 0.85, R * 1.7, R * 1.7);
  else {
    const n = t.shape === 1 ? 3 : 10;
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / n;
      const q = t.shape === 3 && i % 2 ? R * 0.48 : R * 1.1;
      g.lineTo(x + Math.cos(a) * q, cy + Math.sin(a) * q + (t.shape === 1 ? R * 0.15 : 0));
    }
  }
  g.closePath();
  if (t.fill === 0) {
    g.fillStyle = col;
    g.fill();
  } else if (t.fill === 1) {
    g.save();
    g.clip();
    g.strokeStyle = col;
    g.lineWidth = Math.max(1.5, r * 0.12);
    g.setLineDash([]);
    const step = Math.max(4, r * 0.32);
    const path = new Path2D();
    for (let k = -r * 2.4; k < r * 2.4; k += step) {
      path.moveTo(x + k - r, cy + r * 1.2);
      path.lineTo(x + k + r, cy - r * 1.2);
    }
    g.stroke(path);
    g.restore();
  }
  g.strokeStyle = col;
  g.lineWidth = Math.max(1.5, r * 0.1);
  g.stroke();
  g.fillStyle = '#fef3c7';
  const gap = r * 0.46;
  for (let i = 0; i < t.dots; i++) {
    g.beginPath();
    g.arc(x + (i - (t.dots - 1) / 2) * gap, y + r * 0.95, Math.max(1.6, r * 0.15), 0, Math.PI * 2);
    g.fill();
  }
}
function drawFigure(g: CanvasRenderingContext2D, f: Figure, x: number, y: number, r: number): void {
  f.forEach((t, i) => drawToken(g, t, x + (i - (f.length - 1) / 2) * r * 2.3, y, r));
}

const focusOf = (r: Rule, S: (typeof STRINGS)['en']): string => {
  if (r.k === 'and' || r.k === 'or' || r.k === 'xor') return `${focusOf(r.l, S)} + ${focusOf(r.r, S)}`;
  return 'a' in r ? S.attr[r.a] : S.attr.dots;
};

function make(env: TrialEnv): Trial {
  const S = pickStrings(STRINGS, env.locale);
  const p = makePuzzle(env.rng, env.level);
  const log: { f: Figure; ok: boolean }[] = [{ f: p.yes, ok: true }, { f: p.no, ok: false }];
  let tests = 0;
  let cur: Figure = p.yes.map((t) => ({ ...t }));
  let note = '';
  let lamp: boolean | null = null;
  let sorting = false;
  const marks: boolean[] = new Array(EXAM).fill(false);
  let verdict: Verdict | null = null;

  const turn = (i: number, a: Attr) => {
    const t = cur[i]!;
    const base = a === 'dots' ? 1 : 0;
    cur = cur.map((q, j) => (j === i ? { ...q, [a]: ((t[a] - base + 1) % SIZES[a]) + base } : q));
    lamp = null;
    note = '';
    env.beep(420, 30);
  };
  const test = () => {
    if (tests >= MAX_TESTS) {
      note = S.full;
      return;
    }
    const was = log.find((e) => key(e.f) === key(cur));
    if (was) {
      lamp = was.ok;
      note = S.again;
      return;
    }
    const ok = obeys(cur, p.rule);
    tests++;
    log.push({ f: cur, ok });
    lamp = ok;
    note = '';
    env.beep(ok ? 740 : 220, 120);
  };
  const submit = () => {
    const wrong = p.exam.filter((f, i) => obeys(f, p.rule) !== marks[i]).length;
    verdict = { stars: starsFor(wrong, tests, p.par), why: S.why(S.rule(p.rule)) };
  };

  const drawLog = (ui: Ui) => {
    const cols = [6, 4, 3][p.tokens - 1]!;
    const cw = (W - 20) / cols;
    const ch = p.tokens === 1 ? 62 : 40;
    const r = [17, 13, 13][p.tokens - 1]!;
    log.forEach((e, i) => {
      const x = 10 + (i % cols) * cw;
      const y = 72 + Math.floor(i / cols) * (ch + 4);
      ui.box(x + 2, y, cw - 4, ch, 7, e.ok ? 'rgba(34,197,94,0.22)' : 'rgba(248,113,113,0.16)', e.ok ? '#4ade80' : 'rgba(248,113,113,0.55)');
      drawFigure(ui.g, e.f, x + cw / 2 - 4, y + ch / 2 - 1, r);
      ui.text(e.ok ? '✓' : '✗', x + cw - 10, y + 9, 12, e.ok ? '#86efac' : '#fca5a5', 'center', undefined, 900);
    });
  };
  return {
    render(ui) {
      ui.text(S.tests(tests, p.par), 12, 59, 12, '#fde68a', 'left');
      if (note) ui.text(note, W - 12, 59, 12, '#fca5a5', 'right');
      drawLog(ui);
      if (sorting) {
        ui.text(S.sort, W / 2, 306, 14, '#ffedd5', 'center', W - 20);
        p.exam.forEach((f, i) => {
          const x = 10 + (i % 3) * 114;
          const y = 322 + Math.floor(i / 3) * 102;
          const on = marks[i]!;
          ui.box(x, y, 108, 94, 12, on ? 'rgba(34,197,94,0.25)' : 'rgba(0,0,0,0.3)', on ? '#4ade80' : 'rgba(255,255,255,0.2)', 2);
          drawFigure(ui.g, f, x + 54, y + 42, p.tokens === 3 ? 14 : 20);
          ui.text(on ? '✓' : '✗', x + 94, y + 14, 16, on ? '#86efac' : '#a8a29e', 'center', undefined, 900);
          ui.hot(x, y, 108, 94, () => {
            marks[i] = !marks[i];
            env.beep(marks[i] ? 620 : 380, 40);
          }, { key: i + 1 });
        });
        ui.btn(10, 534, 120, 46, S.back, () => (sorting = false));
        ui.btn(140, 534, 210, 46, S.submit, submit, { fill: '#f59e0b', ink: '#1c1008' });
        return;
      }
      // The bench, with its lamp.
      const g = ui.g;
      if (lamp !== null) {
        const glow = g.createRadialGradient(W / 2, 344, 4, W / 2, 344, 130);
        glow.addColorStop(0, lamp ? 'rgba(74,222,128,0.5)' : 'rgba(248,113,113,0.35)');
        glow.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = glow;
        g.fillRect(0, 284, W, 130);
      }
      ui.box(20, 396, W - 40, 10, 4, '#7c4a1e');
      drawFigure(g, cur, W / 2, 352, p.tokens === 3 ? 30 : 34);
      ui.box(W - 54, 302, 34, 34, 17, lamp === null ? '#44403c' : lamp ? '#22c55e' : '#dc2626', '#1c1917', 3);
      ui.text(lamp === null ? '?' : lamp ? '✓' : '✗', W - 37, 320, 18, '#fff', 'center', undefined, 900);
      const colW = (W - 20) / p.tokens;
      cur.forEach((t, i) => {
        ATTRS.forEach((a, j) => {
          const w = p.tokens === 1 ? 108 : colW - 6;
          const x = p.tokens === 1 ? 10 + j * 114 : 13 + i * colW;
          const y = p.tokens === 1 ? 424 : 412 + j * 38;
          const h = p.tokens === 1 ? 64 : 34;
          ui.btn(x, y, w, h, p.tokens === 1 ? '' : S.attr[a], () => turn(i, a), { fill: '#57341a', edge: '#a16207', size: 13 });
          if (p.tokens === 1) {
            ui.text(S.attr[a], x + w / 2, y + 16, 13, '#fde68a');
            ui.text('⟳', x + w / 2, y + 44, 20, '#ffedd5');
          }
          void t;
        });
      });
      ui.btn(10, 534, 150, 46, S.test, test, { fill: '#16a34a', size: 17, off: tests >= MAX_TESTS });
      ui.btn(170, 534, 180, 46, S.ready, () => (sorting = true), { fill: '#f59e0b', ink: '#1c1008' });
    },
    hint() {
      const r = p.rule.k;
      const whole = p.tokens > 1 && (['rising', 'falling', 'midMost'].includes(r));
      note = S.hint(whole ? S.parts : focusOf(p.rule, S));
      return true;
    },
    result: () => verdict,
  };
}

export const spec: IqSpec = {
  id: 'rulesmith',
  theme: { bg: '#241610', panel: '#4a2c17', accent: '#fbbf24', ink: '#ffedd5' },
  words: (l) => pickStrings(STRINGS, l),
  fresh: true,
  make,
  backdrop(g) {
    // A workshop wall of planks.
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 ? '#2a1a12' : '#261710';
      g.fillRect(0, i * 80, W, 78);
    }
  },
};
