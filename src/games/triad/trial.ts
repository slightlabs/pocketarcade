import type { IqSpec, Trial, TrialEnv, Verdict } from '../shared/iq/engine';
import { W, type Ui } from '../shared/iq/ui';
import { pickStrings } from '../shared/i18n';
import { bandFor, isTriad, makePairs, makeTable, sameCard, starsFor, third, triads, type Card } from './logic';
import { STRINGS } from './strings';

const COL = ['#dc2626', '#2563eb', '#15803d'];

function figure(g: CanvasRenderingContext2D, c: Card, x: number, y: number, r: number): void {
  g.save();
  g.translate(x, y);
  g.beginPath();
  if (c[1] === 0) g.arc(0, 0, r * 0.95, 0, Math.PI * 2);
  else if (c[1] === 1) {
    g.moveTo(0, -r);
    g.lineTo(r, r * 0.8);
    g.lineTo(-r, r * 0.8);
    g.closePath();
  } else g.rect(-r * 0.85, -r * 0.85, r * 1.7, r * 1.7);
  g.fillStyle = COL[c[0]]!;
  g.strokeStyle = COL[c[0]]!;
  g.lineWidth = 3;
  if (c[3] === 0) g.fill();
  g.stroke();
  if (c[3] === 2) {
    g.clip();
    g.lineWidth = 2;
    g.beginPath();
    for (let i = -r; i <= r; i += 5) {
      g.moveTo(i, -r);
      g.lineTo(i, r);
    }
    g.stroke();
  }
  g.restore();
}
function card(ui: Ui, c: Card, x: number, y: number, w: number, h: number, edge?: string): void {
  ui.box(x, y, w, h, 10, '#fffbeb', edge, 4);
  const n = c[2] + 1;
  const wide = w > h;
  const r = Math.min(wide ? w / 9 : w / 4, h / 8.5);
  for (let i = 0; i < n; i++) {
    const off = (i - (n - 1) / 2) * r * 2.6;
    figure(ui.g, c, x + w / 2 + (wide ? off : 0), y + h / 2 + (wide ? 0 : off), r);
  }
}

function find(env: TrialEnv): Trial {
  const S = pickStrings(STRINGS, env.locale);
  const b = bandFor(env.level);
  const cards = makeTable(env.rng, b);
  const all = triads(cards);
  const got = new Set<string>();
  let sel: number[] = [];
  let told: number[] = [];
  let wrong = 0;
  let note = '';
  let flash = { on: [] as number[], col: '', t: 0 };
  let verdict: Verdict | null = null;

  const tap = (i: number) => {
    if (verdict || flash.t > 0) return;
    note = '';
    sel = sel.includes(i) ? sel.filter((q) => q !== i) : [...sel, i];
    env.beep(420, 30);
    if (sel.length < 3) return;
    const key = [...sel].sort((p, q) => p - q).join();
    if (isTriad(cards[sel[0]!]!, cards[sel[1]!]!, cards[sel[2]!]!)) {
      if (got.has(key)) note = S.found;
      else {
        got.add(key);
        told = [];
        env.beep(780, 120);
        if (got.size === all.length) verdict = { stars: starsFor(wrong), why: S.why };
      }
      flash = { on: sel, col: '#22c55e', t: 0.6 };
    } else {
      wrong++;
      note = S.no;
      env.beep(180, 160);
      flash = { on: sel, col: '#ef4444', t: 0.8 };
      if (wrong >= 3) {
        flash = { on: all.find((t) => !got.has(t.join()))!, col: '#f59e0b', t: 99 };
        verdict = { stars: 0, why: S.lost };
      }
    }
    sel = [];
  };
  return {
    update(dt) {
      flash.t -= dt;
    },
    render(ui) {
      ui.text(note || S.find(all.length - got.size), 12, 64, 15, note ? '#fca5a5' : '#ccfbf1', 'left', undefined, 800);
      ui.text(S.left(3 - wrong), W - 12, 64, 15, '#fda4af', 'right');
      const rows = Math.ceil(cards.length / 3);
      const h = Math.min(130, 400 / rows);
      const top = 290 - (rows * (h + 8)) / 2 + 4;
      cards.forEach((c, i) => {
        const x = 12 + (i % 3) * 114;
        const y = top + Math.floor(i / 3) * (h + 8);
        card(ui, c, x, y, 108, h, flash.t > 0 && flash.on.includes(i) ? flash.col : sel.includes(i) ? '#f59e0b' : told.includes(i) ? '#a78bfa' : undefined);
        ui.hot(x, y, 108, h, () => tap(i));
      });
      // Triads already found.
      let n = 0;
      for (const key of got) {
        const x = 12 + (n % 2) * 172;
        const y = 512 + Math.floor(n / 2) * 36;
        key.split(',').forEach((q, k) => card(ui, cards[Number(q)]!, x + k * 54, y, 50, 32));
        n++;
      }
    },
    hint() {
      const t = all.find((q) => !got.has(q.join()));
      if (!t || told.length) return false;
      told = t.slice(0, 2);
      return true;
    },
    result: () => verdict,
  };
}

function build(env: TrialEnv): Trial {
  const S = pickStrings(STRINGS, env.locale);
  const b = bandFor(env.level);
  const pairs = makePairs(env.rng, b);
  let at = 0;
  let mine: Card = [0, 0, 0, 0];
  let locked = 0;
  let wrong = 0;
  let note = '';
  let verdict: Verdict | null = null;
  const right = () => third(...pairs[at]!);
  const check = () => {
    if (verdict) return;
    if (sameCard(mine, right())) {
      env.beep(780, 120);
      if (at + 1 === pairs.length) verdict = { stars: starsFor(wrong), why: S.whyMake };
      else {
        at++;
        mine = [0, 0, 0, 0];
        locked = 0;
        note = '';
      }
      return;
    }
    wrong++;
    note = S.no;
    env.beep(180, 160);
    if (wrong >= 3) {
      mine = right();
      verdict = { stars: 0, why: S.lostMake };
    }
  };
  return {
    render(ui) {
      ui.text(note || S.make(at + 1, pairs.length), 12, 64, 15, note ? '#fca5a5' : '#ccfbf1', 'left', 270, 800);
      ui.text(S.left(3 - wrong), W - 12, 64, 15, '#fda4af', 'right');
      const [p, q] = pairs[at]!;
      card(ui, p, 12, 84, 106, 150);
      card(ui, q, 127, 84, 106, 150);
      card(ui, mine, 242, 84, 106, 150, '#f59e0b');
      const rowH = Math.min(70, 280 / b.features);
      for (let f = 0; f < b.features; f++)
        for (let v = 0; v < 3; v++) {
          const x = 12 + v * 114;
          const y = 248 + f * rowH;
          const c = mine.map((was, i) => (i === f ? v : i < b.features ? was : 0)) as Card;
          card(ui, c, x, y, 108, rowH - 8, mine[f] === v ? (f < locked ? '#a78bfa' : '#f59e0b') : undefined);
          ui.hot(x, y, 108, rowH - 8, () => {
            if (f < locked) return;
            mine[f] = v;
            note = '';
            env.beep(420, 30);
          });
        }
      ui.btn(90, 534, W - 180, 46, S.check, check, { fill: '#2dd4bf', ink: '#042f2e', size: 17 });
    },
    hint() {
      if (locked >= b.features) return false;
      mine[locked] = right()[locked]!;
      locked++;
      return true;
    },
    result: () => verdict,
  };
}

export const spec: IqSpec = {
  id: 'triad',
  theme: { bg: '#134e4a', panel: '#115e59', accent: '#5eead4', ink: '#f0fdfa' },
  words: (l) => pickStrings(STRINGS, l),
  make: (env) => (bandFor(env.level).mode === 'find' ? find(env) : build(env)),
};
