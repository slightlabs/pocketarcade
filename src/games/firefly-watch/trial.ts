import type { IqSpec, Trial, TrialEnv, Verdict } from '../shared/iq/engine';
import { W } from '../shared/iq/ui';
import { pickStrings } from '../shared/i18n';
import { AREA, bandFor, drift, makeFlies, ROUNDS, starsFor, type Fly } from './logic';
import { STRINGS } from './strings';

type Phase = 'look' | 'fly' | 'pick' | 'show';
const LOOK = 2.4;

function make(env: TrialEnv): Trial {
  const S = pickStrings(STRINGS, env.locale);
  const b = bandFor(env.level);
  let round = 0;
  let flies: Fly[] = [];
  let bushes: { x: number; y: number; r: number }[] = [];
  let phase: Phase = 'look';
  let t = 0;
  let clock = 0;
  let picked = new Set<number>();
  let told = -1;
  let missed = 0;
  let lost = 0;
  let verdict: Verdict | null = null;

  const deal = () => {
    flies = makeFlies(env.rng, b.flies, b.speed);
    bushes = Array.from({ length: b.bushes }, () => ({ x: AREA.x + 50 + env.rng() * (AREA.w - 100), y: AREA.y + 80 + env.rng() * (AREA.h - 160), r: 38 + env.rng() * 14 }));
    picked = new Set();
    told = -1;
    phase = 'look';
    t = 0;
  };
  deal();

  const tap = (i: number) => {
    if (picked.has(i)) {
      if (i !== told) picked.delete(i);
      return;
    }
    picked.add(i);
    env.beep(560, 40);
    if (picked.size < b.targets) return;
    lost = [...picked].filter((k) => k >= b.targets).length;
    missed += lost;
    phase = 'show';
    t = 0;
    env.beep(lost ? 200 : 820, 160);
  };

  return {
    update(dt) {
      t += dt;
      clock += dt;
      if (phase === 'look' && t > LOOK) {
        phase = 'fly';
        t = 0;
      } else if (phase === 'fly') {
        drift(flies, dt, b.speed, env.rng);
        if (t > b.time) {
          phase = 'pick';
          t = 0;
        }
      } else if (phase === 'show' && t > 1.8) {
        round++;
        if (round < ROUNDS) deal();
        else {
          const all = ROUNDS * b.targets;
          verdict = { stars: starsFor(missed), why: S.why(all - missed, all) };
          t = -999;
        }
      }
    },
    render(ui) {
      const { g } = ui;
      ui.text(S.round(Math.min(round + 1, ROUNDS), ROUNDS), 12, 60, 12, '#bbf7d0', 'left');
      const msg = phase === 'look' ? S.look(b.targets) : phase === 'fly' ? S.follow : phase === 'pick' ? S.pick(b.targets - picked.size) : lost ? S.miss(lost) : S.good;
      ui.text(msg, W - 12, 60, 14, phase === 'show' ? (lost ? '#fca5a5' : '#86efac') : '#fde047', 'right', undefined, 800);
      flies.forEach((f, i) => {
        const target = i < b.targets;
        const lit = (phase === 'look' && target && (env.reducedMotion || Math.sin(t * 9) > -0.3)) || (phase === 'show' && target) || (i === told && phase === 'pick');
        if (lit) {
          const glow = g.createRadialGradient(f.x, f.y, 2, f.x, f.y, 30);
          glow.addColorStop(0, 'rgba(253,224,71,0.9)');
          glow.addColorStop(1, 'rgba(253,224,71,0)');
          g.fillStyle = glow;
          g.fillRect(f.x - 30, f.y - 30, 60, 60);
        }
        // Wings, then the body.
        const flap = env.reducedMotion || phase === 'pick' || phase === 'show' ? 0.5 : Math.sin(clock * 24 + i);
        g.fillStyle = 'rgba(220,252,231,0.45)';
        for (const s of [-1, 1]) {
          g.beginPath();
          g.ellipse(f.x + s * 7, f.y - 4, 8, 4, s * (0.5 + flap * 0.3), 0, Math.PI * 2);
          g.fill();
        }
        g.fillStyle = lit ? '#fde047' : '#a3b18a';
        g.beginPath();
        g.ellipse(f.x, f.y + 1, 6, 8, 0, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#3f3f2e';
        g.beginPath();
        g.arc(f.x, f.y - 6, 4, 0, Math.PI * 2);
        g.fill();
      });
      if (phase === 'look' || phase === 'fly')
        for (const q of bushes) {
          for (const [dx, dy, k] of [[-0.5, 0.2, 0.7], [0.5, 0.2, 0.7], [0, -0.2, 0.8]] as const) {
            g.fillStyle = dy < 0 ? '#1c5c34' : '#14532d';
            g.beginPath();
            g.arc(q.x + dx * q.r, q.y + dy * q.r, q.r * k, 0, Math.PI * 2);
            g.fill();
          }
        }
      if (phase === 'pick' || phase === 'show')
        flies.forEach((f, i) => {
          if (picked.has(i)) {
            const ok = phase === 'pick' || i < b.targets;
            g.strokeStyle = ok ? '#4ade80' : '#f87171';
            g.lineWidth = 3;
            g.beginPath();
            g.arc(f.x, f.y, 17, 0, Math.PI * 2);
            g.stroke();
            if (phase === 'show') ui.text(ok ? '✓' : '✗', f.x + 17, f.y - 15, 14, ok ? '#4ade80' : '#f87171', 'center', undefined, 900);
          }
          if (phase === 'pick') ui.hot(f.x - 18, f.y - 18, 36, 36, () => tap(i));
        });
    },
    hint() {
      if (phase !== 'pick') return false;
      const i = flies.findIndex((_, k) => k < b.targets && !picked.has(k));
      if (i < 0) return false;
      told = i;
      tap(i);
      return true;
    },
    result: () => verdict,
  };
}

export const spec: IqSpec = {
  id: 'firefly-watch',
  theme: { bg: '#0b1f1a', panel: '#14382d', accent: '#fde047', ink: '#dcfce7' },
  words: (l) => pickStrings(STRINGS, l),
  fresh: true,
  make,
  backdrop(g) {
    const s = g.createLinearGradient(0, 0, 0, 640);
    s.addColorStop(0, '#0a1a2b');
    s.addColorStop(1, '#0f2e22');
    g.fillStyle = s;
    g.fillRect(0, 0, W, 640);
    g.strokeStyle = 'rgba(34,197,94,0.22)';
    g.lineWidth = 2;
    for (let i = 0; i < 46; i++) {
      const x = i * 8;
      g.beginPath();
      g.moveTo(x, 640);
      g.quadraticCurveTo(x + (i % 3) * 4 - 4, 600, x + (i % 5) * 5 - 10, 545 + ((i * 37) % 30));
      g.stroke();
    }
  },
};
