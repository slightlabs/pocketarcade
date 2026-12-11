import type { IqSpec, Trial, TrialEnv, Verdict } from '../shared/iq/engine';
import { W } from '../shared/iq/ui';
import { pickStrings } from '../shared/i18n';
import { botScore, makePuzzle, randomScore, starsFor, wellsAt, worth } from './logic';
import { STRINGS } from './strings';

function make(env: TrialEnv): Trial {
  const S = pickStrings(STRINGS, env.locale);
  const p = makePuzzle(env.rng, env.level);
  const n = p.wells.length;
  const bot = botScore(env.rng, p);
  const random = randomScore(p);
  const seen: boolean[][] = p.wells.map(() => []);
  const ruled = new Set<number>();
  let bucket = 0;
  let coins = 0;
  let score = 0;
  let best = 0;
  let pull = { i: -1, t: 1, hit: false };
  let verdict: Verdict | null = null;

  const draw = (i: number) => {
    if (verdict || pull.t < 0.6) return;
    const now = wellsAt(p, bucket);
    const w = now[i]!;
    const hit = env.rng() < w.luck;
    seen[i]!.push(hit);
    if (hit) coins += w.pays;
    score += worth(w);
    best += Math.max(...now.map(worth));
    bucket++;
    pull = { i, t: 0, hit };
    env.beep(hit ? 780 : 190, hit ? 90 : 60);
  };

  return {
    update(dt) {
      pull.t = Math.min(1, pull.t + dt * 2.4);
      if (bucket >= p.buckets && pull.t >= 1 && !verdict) verdict = { stars: starsFor(score, bot, random), why: S.why(Math.round((score / best) * 100)) };
    },
    render(ui) {
      const { g } = ui;
      ui.text(S.buckets(p.buckets - bucket), 14, 66, 22, '#fef9c3', 'left', undefined, 800);
      ui.text(S.coins(coins), W - 14, 66, 22, '#fde047', 'right', undefined, 800);
      if (p.later) ui.text(S.rain, W / 2, 66, 11, '#bae6fd');
      const per = n <= 3 ? n : n === 4 ? 2 : 3;
      const rows = Math.ceil(n / per);
      const cw = 340 / per;
      const ch = rows === 1 ? 330 : 236;
      const top = rows === 1 ? 150 : 92;
      for (let i = 0; i < n; i++) {
        const row = Math.floor(i / per);
        const inRow = Math.min(per, n - row * per);
        const cx = W / 2 + ((i % per) - (inRow - 1) / 2) * cw;
        const y = top + row * (ch + 8);
        const mine = pull.i === i;
        const bw = cw - 8;
        ui.box(cx - bw / 2, y, bw, ch, 14, ruled.has(i) ? 'rgba(0,0,0,0.35)' : 'rgba(0,0,0,0.18)', mine && pull.t < 1 ? '#fde047' : undefined, 2);
        // The well.
        const wy = y + 86;
        g.strokeStyle = '#78350f';
        g.lineWidth = 6;
        g.beginPath();
        g.moveTo(cx - 34, wy);
        g.lineTo(cx - 34, wy - 46);
        g.moveTo(cx + 34, wy);
        g.lineTo(cx + 34, wy - 46);
        g.stroke();
        const drop = mine && pull.t < 1 ? Math.sin(pull.t * Math.PI) * 34 : 0;
        g.strokeStyle = '#d6d3d1';
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(cx, wy - 46);
        g.lineTo(cx, wy - 30 + drop);
        g.stroke();
        ui.text('🪣', cx, wy - 20 + drop, 20);
        g.fillStyle = ['#b91c1c', '#1d4ed8', '#7e22ce', '#c2410c', '#0f766e', '#be185d'][i]!;
        g.beginPath();
        g.moveTo(cx, y + 8);
        g.lineTo(cx + 48, y + 42);
        g.lineTo(cx - 48, y + 42);
        g.fill();
        ui.box(cx - 42, wy, 84, 44, 8, '#a8a29e');
        g.strokeStyle = 'rgba(68,64,60,0.45)';
        g.lineWidth = 1.5;
        for (let r = 0; r < 3; r++) {
          g.beginPath();
          g.moveTo(cx - 42, wy + 14 + r * 14);
          g.lineTo(cx + 42, wy + 14 + r * 14);
          for (let k = 0; k < 3; k++) {
            const bx = cx - 28 + k * 28 + (r % 2) * 12;
            g.moveTo(bx, wy + r * 14);
            g.lineTo(bx, wy + 14 + r * 14);
          }
          g.stroke();
        }
        g.fillStyle = '#1c1917';
        g.beginPath();
        g.ellipse(cx, wy + 2, 42, 10, 0, 0, Math.PI * 2);
        g.fill();
        if (mine && pull.t > 0.4 && pull.t < 1) {
          const up = (pull.t - 0.4) * 40;
          ui.text(pull.hit ? `+${p.wells[i]!.pays} 🪙` : '✗', cx, wy - 26 - up, 22, pull.hit ? '#fde047' : '#d6d3d1', 'center', undefined, 900);
        }
        const pays = wellsAt(p, bucket)[i]!.pays;
        if (p.wells.some((w) => w.pays > 1)) ui.text('🪙'.repeat(pays), cx, wy + 26, 15);
        const s = seen[i]!;
        ui.text(S.tally(s.filter(Boolean).length, s.length), cx, wy + 62, 13, '#fef9c3');
        const size = Math.min(15, (bw - 10) / 8);
        s.slice(-16).forEach((hit, k) => {
          g.fillStyle = hit ? '#fde047' : 'rgba(255,255,255,0.25)';
          g.beginPath();
          g.arc(cx + ((k % 8) - 3.5) * size, wy + 82 + Math.floor(k / 8) * 15, 5, 0, Math.PI * 2);
          g.fill();
        });
        if (verdict) ui.text(`${Math.round(wellsAt(p, p.buckets)[i]!.luck * 100)}%`, cx, wy + 120, 18, '#fff', 'center', undefined, 900);
        else if (ruled.has(i)) ui.text('✗', cx, wy + 122, 20, '#fca5a5');
        ui.hot(cx - bw / 2, y, bw, ch, () => draw(i), { key: i + 1 });
      }
    },
    hint() {
      const now = wellsAt(p, bucket);
      const order = now.map((_, i) => i).filter((i) => !ruled.has(i)).sort((a, b) => worth(now[a]!) - worth(now[b]!));
      if (order.length < 2) return false;
      ruled.add(order[0]!);
      return true;
    },
    result: () => verdict,
  };
}

export const spec: IqSpec = {
  id: 'lucky-wells',
  theme: { bg: '#3f6212', panel: '#365314', accent: '#fde047', ink: '#f7fee7' },
  words: (l) => pickStrings(STRINGS, l),
  fresh: true,
  make,
};
