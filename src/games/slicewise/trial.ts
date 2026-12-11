import type { IqSpec, Trial, TrialEnv, Verdict } from '../shared/iq/engine';
import { W, type Ui } from '../shared/iq/ui';
import { pickStrings } from '../shared/i18n';
import { cross, dot, facesOf, LIMIT, makePuzzle, middle, plane, same, section, SOLIDS, starsFor, sub, type Knob, type P2, type P3 } from './logic';
import { STRINGS } from './strings';

/** Where we look from: a little above, and off to one side. */
const AZ = 0.5;
const EL = 0.5;
const CAM: P3 = [Math.sin(AZ) * Math.cos(EL), Math.sin(EL), Math.cos(AZ) * Math.cos(EL)];
const RIGHT: P3 = [Math.cos(AZ), 0, -Math.sin(AZ)];
const UP = cross(CAM, RIGHT);
const K = 88;
const at = (p: P3): P2 => [W / 2 + dot(p, RIGHT) * K, 186 - dot(p, UP) * K];

function make(env: TrialEnv): Trial {
  const S = pickStrings(STRINGS, env.locale);
  const p = makePuzzle(env.rng, env.level);
  const solid = SOLIDS[p.shape];
  const faces = facesOf(solid).map((f) => {
    const n = cross(sub(f[1]!, f[0]!), sub(f[2]!, f[1]!));
    const len = Math.hypot(...n);
    return { f, n: n.map((q) => q / len) as P3 };
  });
  let blade = { ...p.start };
  const locked = new Set<Knob>();
  let cut: P2[] | null = null;
  let wrong = 0;
  let note = '';
  let verdict: Verdict | null = null;

  const move = (k: Knob, by: number) => {
    const [lo, hi] = LIMIT[k];
    const to = blade[k] + by;
    blade = { ...blade, [k]: k === 'turn' ? (to + 12) % 12 : Math.max(lo, Math.min(hi, to)) };
    note = '';
    env.beep(380, 20);
  };
  const slice = () => {
    const face = section(solid, blade);
    if (face.length < 3) {
      note = S.miss;
      return;
    }
    cut = face;
    if (same(p.target, face)) {
      verdict = { stars: starsFor(wrong), why: S.why };
      return;
    }
    wrong++;
    note = S.no;
    env.beep(180, 160);
    if (wrong >= 3) {
      blade = { ...p.answer };
      verdict = { stars: 0, why: S.lost };
    }
  };

  const path = (g: CanvasRenderingContext2D, pts: P2[]) => {
    g.beginPath();
    pts.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])));
    g.closePath();
  };
  const card = (ui: Ui, x: number, label: string, face: P2[] | null, col: string) => {
    const { g } = ui;
    ui.box(x, 336, 164, 112, 10, '#fef3c7');
    g.save();
    g.beginPath();
    g.rect(x, 336, 164, 112);
    g.clip();
    g.strokeStyle = 'rgba(146,64,14,0.15)';
    g.lineWidth = 1;
    const u = 36;
    for (let i = -4; i <= 4; i++) {
      g.beginPath();
      g.moveTo(x + 82 + (i * u) / 2, 336);
      g.lineTo(x + 82 + (i * u) / 2, 448);
      g.moveTo(x, 392 + (i * u) / 2);
      g.lineTo(x + 164, 392 + (i * u) / 2);
      g.stroke();
    }
    if (face) {
      const m = middle(face);
      path(g, face.map(([a, b]): P2 => [x + 82 + (a - m[0]) * u, 392 - (b - m[1]) * u]));
      g.fillStyle = col;
      g.fill();
      g.strokeStyle = '#451a03';
      g.lineWidth = 2;
      g.stroke();
    }
    g.restore();
    ui.text(label, x + 8, 347, 11, '#78350f', 'left');
  };

  return {
    render(ui) {
      const { g } = ui;
      const { n, u, v, d } = plane(blade);
      const back = (q: { n: P3 }) => dot(q.n, CAM) < 0;
      for (const q of faces) {
        if (!back(q)) continue;
        path(g, q.f.map(at));
        g.fillStyle = 'rgba(120,53,15,0.55)';
        g.fill();
        g.strokeStyle = 'rgba(253,230,138,0.25)';
        g.lineWidth = 1;
        g.stroke();
      }
      const inPlane = (a: number, b: number): P3 => [0, 1, 2].map((i) => n[i]! * d + u[i]! * a + v[i]! * b) as P3;
      const R = 1.45;
      const sheet = [[-R, -R], [R, -R], [R, R], [-R, R]].map(([a, b]) => at(inPlane(a!, b!)));
      path(g, sheet);
      g.fillStyle = 'rgba(248,113,113,0.16)';
      g.fill();
      g.strokeStyle = 'rgba(248,113,113,0.7)';
      g.lineWidth = 1.5;
      g.stroke();
      const face = section(solid, blade).map(([a, b]) => at(inPlane(a, b)));
      if (face.length > 2) {
        path(g, face);
        g.fillStyle = 'rgba(254,202,202,0.75)';
        g.fill();
      }
      for (const q of faces) {
        if (back(q)) continue;
        path(g, q.f.map(at));
        const l = 46 + 14 * q.n[1] + 8 * q.n[2];
        g.fillStyle = `hsla(36,88%,${l}%,0.5)`;
        g.fill();
        g.strokeStyle = '#fde68a';
        g.lineWidth = faces.length > 12 ? 0.5 : 2;
        g.stroke();
      }
      if (face.length > 2) {
        path(g, face);
        g.strokeStyle = '#dc2626';
        g.lineWidth = 3;
        g.stroke();
      }
      card(ui, 10, S.want, p.target, '#fbbf24');
      card(ui, 186, S.yours, cut, '#fca5a5');
      const w = 112;
      p.knobs.forEach((k, i) => {
        const x = W / 2 + (i - (p.knobs.length - 1) / 2) * 116 - w / 2;
        const lock = locked.has(k);
        ui.text(`${S.knobs[k]}${k === 'tilt' ? ` ${blade.tilt * 15}°` : k === 'turn' ? ` ${blade.turn * 30}°` : ` ${blade.lift}`}`, x + w / 2, 464, 12, lock ? '#fde047' : '#fde68a');
        ui.btn(x, 476, w / 2 - 2, 46, k === 'lift' ? '▼' : k === 'turn' ? '↺' : '−', () => move(k, -1), { off: lock, size: 18 });
        ui.btn(x + w / 2 + 2, 476, w / 2 - 2, 46, k === 'lift' ? '▲' : k === 'turn' ? '↻' : '+', () => move(k, 1), { off: lock, size: 18 });
      });
      ui.text(note || S.left(3 - wrong), 12, 556, 12, note ? '#fca5a5' : '#fde68a', 'left', 190);
      ui.btn(W - 152, 534, 140, 46, S.cut, slice, { fill: '#dc2626', size: 17 });
    },
    restart() {
      const next = { ...p.start };
      for (const k of locked) next[k] = blade[k];
      blade = next;
      note = '';
    },
    hint() {
      const k = p.knobs.find((q) => !locked.has(q));
      if (!k) return false;
      blade = { ...blade, [k]: p.answer[k] };
      locked.add(k);
      return true;
    },
    result: () => verdict,
  };
}

export const spec: IqSpec = {
  id: 'slicewise',
  theme: { bg: '#422006', panel: '#5c3010', accent: '#fbbf24', ink: '#fef3c7' },
  words: (l) => pickStrings(STRINGS, l),
  make,
};
