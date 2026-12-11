import type { IqSpec, Trial, TrialEnv, Verdict } from '../shared/iq/engine';
import { W } from '../shared/iq/ui';
import { pickStrings } from '../shared/i18n';
import { alike, fire, makePuzzle, portAt, starsFor, type Fate } from './logic';
import { STRINGS } from './strings';

const PAIR = ['#60a5fa', '#4ade80', '#facc15', '#c084fc', '#fb923c', '#f472b6', '#2dd4bf', '#a3e635', '#e879f9', '#94a3b8', '#fca5a5', '#93c5fd', '#fde68a', '#86efac'];

function make(env: TrialEnv): Trial {
  const S = pickStrings(STRINGS, env.locale);
  const p = makePuzzle(env.rng, env.level);
  const { n } = p;
  const u = 340 / (n + 2);
  const x0 = (W - 340) / 2 + u;
  const y0 = 88 + u;
  let marks = new Map<number, 'gem' | 'no'>();
  const fixed = new Set<number>();
  /** What each port showed, and its letter if the ray came out elsewhere. */
  const shown = new Map<number, { fate: Fate; letter: number }>();
  let letters = 0;
  let rays = p.rays;
  let wrong = 0;
  let note = '';
  let show = false;
  let verdict: Verdict | null = null;

  const gems = () => [...marks].filter(([, m]) => m === 'gem').map(([c]) => c).sort((a, b) => a - b);
  const shoot = (port: number) => {
    if (verdict || shown.has(port)) return;
    if (!rays) {
      note = S.none;
      return;
    }
    rays--;
    note = '';
    const fate = fire(n, p.crystals, port);
    const letter = typeof fate === 'number' ? letters++ : -1;
    shown.set(port, { fate, letter });
    if (typeof fate === 'number') shown.set(fate, { fate: port, letter });
    env.beep(fate === 'in' ? 200 : fate === 'back' ? 360 : 640, 90);
  };
  const mark = (c: number) => {
    if (verdict || fixed.has(c)) return;
    const was = marks.get(c);
    if (!was) marks.set(c, 'gem');
    else if (was === 'gem') marks.set(c, 'no');
    else marks.delete(c);
    note = '';
    env.beep(420, 30);
  };
  const check = () => {
    const g = gems();
    if (g.length !== p.crystals.length) {
      note = S.count(p.crystals.length);
      return;
    }
    if (alike(n, g, p.crystals)) {
      verdict = { stars: starsFor(wrong), why: S.why };
      show = true;
      return;
    }
    wrong++;
    note = S.no;
    env.beep(180, 160);
    if (wrong >= 3) {
      show = true;
      marks = new Map(p.crystals.map((c) => [c, 'gem']));
      verdict = { stars: 0, why: S.lost };
    }
  };

  return {
    render(ui) {
      const { g } = ui;
      ui.text(S.rays(rays), 12, 66, 14, rays ? '#e0e7ff' : '#fca5a5', 'left', undefined, 800);
      ui.text(S.marks(gems().length, p.crystals.length), W - 12, 66, 14, '#e0e7ff', 'right', undefined, 800);
      ui.box(x0 - 3, y0 - 3, n * u + 6, n * u + 6, 8, '#1e1b4b', '#818cf8', 2);
      for (let c = 0; c < n * n; c++) {
        const x = x0 + (c % n) * u;
        const y = y0 + Math.floor(c / n) * u;
        ui.box(x + 1.5, y + 1.5, u - 3, u - 3, 6, fixed.has(c) ? '#a16207' : show ? '#312e81' : '#4f4a8c');
        // Fog.
        if (!show) {
          g.fillStyle = 'rgba(199,210,254,0.16)';
          g.beginPath();
          g.arc(x + u * 0.4, y + u * 0.55, u * 0.2, 0, Math.PI * 2);
          g.arc(x + u * 0.6, y + u * 0.5, u * 0.25, 0, Math.PI * 2);
          g.fill();
        }
        const m = marks.get(c);
        if (m) ui.text(m === 'gem' ? '💎' : '✕', x + u / 2, y + u / 2, u * (m === 'gem' ? 0.55 : 0.35), '#c7d2fe');
        ui.hot(x, y, u, u, () => mark(c));
      }
      for (let port = 0; port < 4 * n; port++) {
        const q = portAt(n, port);
        const x = x0 + q.x * u;
        const y = y0 + q.y * u;
        const s = shown.get(port);
        const col = !s ? '#312e81' : s.fate === 'in' ? '#b91c1c' : s.fate === 'back' ? '#475569' : PAIR[s.letter % PAIR.length]!;
        ui.box(x + 3, y + 3, u - 6, u - 6, u / 2, col, s ? undefined : '#6366f1', 1.5);
        if (!s) {
          // A little arrow pointing in.
          const cx = x + u / 2;
          const cy = y + u / 2;
          g.fillStyle = '#a5b4fc';
          g.beginPath();
          g.moveTo(cx + q.dx * 7, cy + q.dy * 7);
          g.lineTo(cx - q.dx * 4 + q.dy * 6, cy - q.dy * 4 + q.dx * 6);
          g.lineTo(cx - q.dx * 4 - q.dy * 6, cy - q.dy * 4 - q.dx * 6);
          g.fill();
          ui.hot(x, y, u, u, () => shoot(port));
        } else ui.text(s.fate === 'in' ? '●' : s.fate === 'back' ? '↩' : String.fromCharCode(65 + s.letter), x + u / 2, y + u / 2, u * 0.42, s.letter >= 0 ? '#1e1b4b' : '#fff', 'center', undefined, 900);
      }
      ui.text(S.legend, W / 2, 450, 12, '#c7d2fe');
      ui.text(note || S.left(3 - wrong), W / 2, 486, 13, note ? '#fca5a5' : '#a5b4fc', 'center', W - 20);
      ui.btn(80, 516, W - 160, 52, S.check, check, { fill: '#818cf8', ink: '#1e1b4b', size: 18 });
    },
    restart() {
      for (const c of [...marks.keys()]) if (!fixed.has(c)) marks.delete(c);
    },
    hint() {
      const c = p.crystals.find((q) => !fixed.has(q));
      if (c === undefined) return false;
      fixed.add(c);
      marks.set(c, 'gem');
      return true;
    },
    result: () => verdict,
  };
}

export const spec: IqSpec = {
  id: 'cloudchamber',
  theme: { bg: '#211d4f', panel: '#312e81', accent: '#a5b4fc', ink: '#eef2ff' },
  words: (l) => pickStrings(STRINGS, l),
  make,
};
