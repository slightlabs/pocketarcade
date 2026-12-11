import type { IqSpec, Trial, TrialEnv, Verdict } from '../shared/iq/engine';
import { W } from '../shared/iq/ui';
import { pickStrings } from '../shared/i18n';
import { fits, makePuzzle, starsFor, type Kind } from './logic';
import { NAMES, STRINGS } from './strings';

const FILL: Record<Kind, string> = { true: '#2563eb', liar: '#dc2626', trick: '#d97706' };

function mask(g: CanvasRenderingContext2D, x: number, y: number, r: number, k: Kind | null): void {
  g.fillStyle = k ? FILL[k] : '#475569';
  g.strokeStyle = k ? '#fff' : '#94a3b8';
  g.lineWidth = 2;
  if (k === 'liar') {
    // Horns.
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(x + s * r * 0.35, y - r * 0.75);
      g.lineTo(x + s * r * 0.85, y - r * 1.3);
      g.lineTo(x + s * r * 0.85, y - r * 0.45);
      g.fill();
    }
  }
  g.beginPath();
  g.ellipse(x, y, r * 0.9, r, 0, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  if (k === 'true') {
    g.strokeStyle = '#fde047';
    g.beginPath();
    g.ellipse(x, y - r * 1.2, r * 0.55, r * 0.17, 0, 0, Math.PI * 2);
    g.stroke();
  }
  if (!k) {
    g.fillStyle = '#e2e8f0';
    g.font = `900 ${r}px system-ui, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('?', x, y + 1);
    return;
  }
  g.fillStyle = '#fff';
  for (const s of [-1, 1]) {
    g.beginPath();
    g.ellipse(x + s * r * 0.36, y - r * 0.15, r * 0.17, r * (k === 'liar' ? 0.1 : 0.17), k === 'liar' ? s * 0.5 : 0, 0, Math.PI * 2);
    g.fill();
  }
  g.strokeStyle = '#fff';
  g.beginPath();
  if (k === 'true') g.arc(x, y + r * 0.2, r * 0.42, 0.25, Math.PI - 0.25);
  else if (k === 'liar') {
    g.moveTo(x - r * 0.42, y + r * 0.45);
    for (let i = 1; i <= 4; i++) g.lineTo(x - r * 0.42 + i * r * 0.21, y + r * (i % 2 ? 0.6 : 0.42));
  } else {
    g.moveTo(x - r * 0.4, y + r * 0.35);
    g.quadraticCurveTo(x, y + r * 0.75, x + r * 0.45, y + r * 0.2);
  }
  g.stroke();
}

function make(env: TrialEnv): Trial {
  const S = pickStrings(STRINGS, env.locale);
  const p = makePuzzle(env.rng, env.level);
  const guess: (Kind | null)[] = new Array(p.n).fill(null);
  const fixed = new Set<number>();
  const cycle: Kind[] = p.trickster ? ['true', 'liar', 'trick'] : ['true', 'liar'];
  let wrong = 0;
  let clash = -1;
  let note = '';
  let verdict: Verdict | null = null;

  const tap = (i: number) => {
    if (fixed.has(i)) return;
    const k = guess[i];
    guess[i] = k ? (cycle[(cycle.indexOf(k) + 1) % cycle.length]!) : cycle[0]!;
    clash = -1;
    note = '';
    env.beep(guess[i] === 'true' ? 520 : guess[i] === 'liar' ? 320 : 420, 40);
  };
  const check = () => {
    if (guess.some((x) => !x)) {
      note = S.fill;
      return;
    }
    const w = guess as Kind[];
    if (p.trickster && w.filter((k) => k === 'trick').length !== 1) {
      note = S.oneTrick;
      return;
    }
    const bad = w.findIndex((_, i) => !fits(i, p, w));
    if (bad < 0) {
      verdict = { stars: starsFor(wrong), why: S.why(p.answer) };
      return;
    }
    wrong++;
    clash = bad;
    note = S.clash(bad);
    env.beep(180, 160);
    if (wrong >= 3) verdict = { stars: 0, why: S.why(p.answer) };
  };

  return {
    render(ui) {
      const h = Math.min(96, 474 / p.n);
      const y0 = 54 + (474 - h * p.n) / 2;
      for (let i = 0; i < p.n; i++) {
        const y = y0 + i * h;
        const k = guess[i] ?? null;
        ui.box(10, y + 2, W - 20, h - 5, 14, 'rgba(2,12,24,0.55)', clash === i ? '#f87171' : 'rgba(255,255,255,0.14)', clash === i ? 3 : 1);
        mask(ui.g, 46, y + h * 0.45, h > 80 ? 24 : 17, k);
        if (k) ui.text(S.kind[k], 46, y + h - 12, 9, '#fff', 'center', 62, 800);
        if (fixed.has(i)) ui.text('🔒', 74, y + 14, 10);
        ui.text(NAMES[i]!, 88, y + 15, 12, '#7dd3fc', 'left', undefined, 800);
        ui.para(S.say(p.claims[i]!, i), 88, y + 33, W - 110, 13.5, '#e0f2fe', 'left');
        ui.hot(10, y + 2, W - 20, h - 5, () => tap(i), { key: i + 1 });
      }
      ui.text(note || S.left(3 - wrong), W / 2, 538, 12, note ? '#fca5a5' : '#bae6fd');
      ui.btn(60, 549, W - 120, 34, S.check, check, { fill: '#38bdf8', ink: '#04121f', size: 15 });
    },
    hint() {
      const i = guess.findIndex((k, j) => !fixed.has(j) && k !== p.answer[j]);
      const j = i >= 0 ? i : [...Array(p.n).keys()].find((q) => !fixed.has(q)) ?? -1;
      if (j < 0) return false;
      guess[j] = p.answer[j]!;
      fixed.add(j);
      clash = -1;
      return true;
    },
    result: () => verdict,
  };
}

export const spec: IqSpec = {
  id: 'two-faces',
  theme: { bg: '#0a2238', panel: '#123a57', accent: '#38bdf8', ink: '#e0f2fe' },
  words: (l) => pickStrings(STRINGS, l),
  fresh: true,
  make,
  backdrop(g, time) {
    const sky = g.createLinearGradient(0, 0, 0, 640);
    sky.addColorStop(0, '#0a1a33');
    sky.addColorStop(1, '#0f4c5c');
    g.fillStyle = sky;
    g.fillRect(0, 0, W, 640);
    g.fillStyle = 'rgba(254,249,195,0.16)';
    g.beginPath();
    g.arc(318, 92, 22, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#0b3140';
    g.beginPath();
    g.ellipse(180, 640, 230, 90, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = 'rgba(186,230,253,0.15)';
    g.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const x = ((i * 97 + time * 8) % 440) - 60;
      g.beginPath();
      g.moveTo(x, 596 + i * 9);
      g.lineTo(x + 46, 596 + i * 9);
      g.stroke();
    }
  },
};
