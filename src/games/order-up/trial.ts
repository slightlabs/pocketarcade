import type { IqSpec, Trial, TrialEnv, Verdict } from '../shared/iq/engine';
import { W } from '../shared/iq/ui';
import { pickStrings } from '../shared/i18n';
import { arrive, DISHES, DRINKS, filling, MAX_MISSES, over, serve, startRun, starsFor, type Order } from './logic';
import { STRINGS } from './strings';

const COATS = ['#60a5fa', '#f472b6', '#34d399', '#fbbf24', '#a78bfa', '#fb7185', '#22d3ee'];
const SKIN = ['#f5d0a9', '#c68642', '#8d5524', '#ffdbac', '#e0ac69'];
const HAIR = ['#1c1917', '#78350f', '#eab308', '#9ca3af', '#7c2d12'];

function person(g: CanvasRenderingContext2D, x: number, y: number, id: number, dim: boolean): void {
  g.globalAlpha = dim ? 0.75 : 1;
  g.fillStyle = COATS[(id * 3) % COATS.length]!;
  g.beginPath();
  g.roundRect?.(x - 20, y, 40, 56, [16, 16, 4, 4]);
  g.fill();
  g.fillStyle = HAIR[(id * 2 + 1) % HAIR.length]!;
  g.beginPath();
  g.arc(x, y - 15, 17, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = SKIN[(id * 2) % SKIN.length]!;
  g.beginPath();
  g.arc(x, y - 11, 14, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#1c1917';
  for (const s of [-1, 1]) {
    g.beginPath();
    g.arc(x + s * 5, y - 12, 1.8, 0, Math.PI * 2);
    g.fill();
  }
  g.strokeStyle = '#1c1917';
  g.lineWidth = 1.5;
  g.beginPath();
  g.arc(x, y - 8, 5, 0.3, Math.PI - 0.3);
  g.stroke();
  g.globalAlpha = 1;
}

const show = (o: Order) => DISHES[o.dish]! + (o.drink >= 0 ? DRINKS[o.drink]! : '');

function make(env: TrialEnv): Trial {
  const S = pickStrings(STRINGS, env.locale);
  const r = startRun(env.rng, env.level);
  const { back, drinks, dishes, patience } = r.band;
  let dish = -1;
  let drink = -1;
  let wait = patience;
  let slide = 0;
  let note = '';
  let good = true;
  let noteT = 0;
  let peek = false;
  let verdict: Verdict | null = null;

  const after = () => {
    dish = -1;
    drink = -1;
    peek = false;
    wait = patience;
    slide = env.reducedMotion ? 0 : 1;
    if (over(r)) verdict = { stars: starsFor(r.misses), why: S.why(r.served - r.misses, back) };
  };
  const give = (o: Order | null) => {
    const want = show(r.orders[r.served]!);
    good = serve(r, o);
    note = good ? S.right : o ? S.wrong(want) : S.late(want);
    noteT = good ? 0.8 : 1.6;
    env.beep(good ? 700 : 190, good ? 80 : 200);
    after();
  };
  const choose = (d: number, k: number) => {
    if (d >= 0) dish = d;
    if (k >= 0) drink = k;
    env.beep(480, 30);
    if (dish >= 0 && (!drinks || drink >= 0)) give({ dish, drink: drinks ? drink : -1 });
  };
  const next = () => {
    arrive(r);
    env.beep(560, 60);
    slide = env.reducedMotion ? 0 : 1;
  };

  return {
    update(dt) {
      slide = Math.max(0, slide - dt * 4);
      noteT = Math.max(0, noteT - dt);
      if (patience && !filling(r) && !verdict) {
        wait -= dt;
        if (wait <= 0) give(null);
      }
    },
    render(ui) {
      const { g } = ui;
      const fill = filling(r);
      // The shop front, with lanterns.
      ui.box(0, 44, W, 290, 0, '#3b1620');
      for (let i = 0; i < 6; i++) {
        g.fillStyle = i % 2 ? '#b91c1c' : '#fef3c7';
        g.fillRect(i * 60, 44, 60, 22);
      }
      g.fillStyle = '#7c2d12';
      g.fillRect(0, 318, W, 18);
      // The window is on the left.
      const step = 264 / back;
      const px = (k: number) => 48 + k * step;
      ui.box(10, 196, 76, 126, 10, 'rgba(251,191,36,0.2)', '#fbbf24', 2);
      for (let k = Math.min(back, r.arrived - 1 - r.served); k >= 0; k--) {
        const id = r.served + k;
        // Before the queue is full, the newest still stands at the right-hand end.
        const place = fill || r.arrived - r.served <= back ? (r.arrived < r.orders.length ? back - (r.arrived - 1 - id) : k) : k;
        person(g, px(place) + slide * step, 258, id, place !== 0);
      }
      const newest = r.arrived - 1;
      const fresh = newest >= r.served && (fill || newest === r.served + back);
      if (fresh) {
        ui.box(W - 136, 108, 124, 72, 16, '#fff');
        g.fillStyle = '#fff';
        g.beginPath();
        g.moveTo(W - 70, 178);
        g.lineTo(W - 52, 178);
        g.lineTo(W - 50, 206);
        g.fill();
        ui.text(show(r.orders[newest]!), W - 74, 146, drinks ? 36 : 44);
        ui.text(S.learn, W - 74, 94, 11, '#fde68a');
      }
      if (!fill) {
        ui.text(peek ? show(r.orders[r.served]!) : '?', 48, 178, peek ? 26 : 30, '#fbbf24', 'center', undefined, 900);
        if (patience) {
          ui.box(12, 326, 72, 7, 3, 'rgba(0,0,0,0.5)');
          ui.box(12, 326, Math.max(1, (72 * wait) / patience), 7, 3, wait < 3 ? '#f87171' : '#4ade80');
        }
      }
      ui.text(S.left(r.orders.length - r.served), 12, 82, 12, '#fde68a', 'left');
      ui.text('♥'.repeat(MAX_MISSES - r.misses), W - 12, 78, 14, '#f87171', 'right');
      if (noteT > 0) ui.text(note, 150, 122, 14, good ? '#86efac' : '#fca5a5', 'center', 180, 800);
      if (fill) {
        ui.btn(60, 430, W - 120, 60, S.next, next, { fill: '#f59e0b', ink: '#1c0a08', size: 18 });
        return;
      }
      ui.text(S.serve, W / 2, 354, 14, '#fde68a');
      for (let i = 0; i < dishes; i++) {
        const x = 10 + (i % 3) * 115;
        const y = 372 + Math.floor(i / 3) * (drinks ? 66 : 92);
        const h = drinks ? 60 : 84;
        ui.box(x, y, 110, h, 12, dish === i ? '#166534' : '#5b2330', dish === i ? '#4ade80' : '#9f4456', 2);
        ui.text(DISHES[i]!, x + 55, y + h / 2 + 1, drinks ? 34 : 42);
        ui.text(String(i + 1), x + 9, y + 11, 10, '#e7b8c2');
        ui.hot(x, y, 110, h, () => choose(i, -1), { key: i + 1 });
      }
      if (drinks)
        DRINKS.forEach((d, i) => {
          const x = 10 + i * 115;
          ui.box(x, 512, 110, 60, 12, drink === i ? '#166534' : '#1e3a5f', drink === i ? '#4ade80' : '#3b82f6', 2);
          ui.text(d, x + 55, 543, 32);
          ui.text(String(i + 7), x + 9, 523, 10, '#bfdbfe');
          ui.hot(x, 512, 110, 60, () => choose(-1, i), { key: i + 7 });
        });
    },
    hint() {
      if (filling(r) || peek) return false;
      peek = true;
      return true;
    },
    result: () => verdict,
  };
}

export const spec: IqSpec = {
  id: 'order-up',
  theme: { bg: '#2a0f17', panel: '#5b2330', accent: '#fbbf24', ink: '#ffe4e6' },
  words: (l) => pickStrings(STRINGS, l),
  fresh: true,
  make,
};
