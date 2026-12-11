import type { IqSpec, Trial, TrialEnv, Verdict } from '../shared/iq/engine';
import { W, type Ui } from '../shared/iq/ui';
import { shuffle } from '../shared/iq/rules';
import { pickStrings } from '../shared/i18n';
import { bandFor, choices, KINDS, makeGuests, NAMES, starsFor, TREATS, type Look } from './logic';
import { STRINGS } from './strings';

const SKIN = ['#f6d3b3', '#e0ac7e', '#a9714b', '#6b4226'];
const HAIR = ['#1f1511', '#8a4b1f', '#e5b64a', '#c2410c', '#9ca3af'];
const COAT = ['#ef4444', '#3b82f6', '#22c55e', '#f59e0b', '#ec4899', '#14b8a6'];

/** A guest, in a box about 200 across centred at x, y. */
function drawGuest(g: CanvasRenderingContext2D, l: Look, x: number, y: number, k: number): void {
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  const oval = (cx: number, cy: number, rx: number, ry: number, col: string) => {
    g.fillStyle = col;
    g.beginPath();
    g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    g.fill();
  };
  const hair = HAIR[l.hair]!;
  const skin = SKIN[l.skin]!;
  // Hair behind the head.
  if (l.style === 1) {
    oval(0, -22, 58, 60, hair);
    g.fillRect(-58, -22, 116, 84);
  }
  if (l.style === 3) for (let i = 0; i < 12; i++) oval(Math.cos((i * Math.PI) / 6) * 50, -24 + Math.sin((i * Math.PI) / 6) * 50, 20, 20, hair);
  // Shoulders, neck, head.
  g.fillStyle = COAT[l.coat]!;
  g.beginPath();
  g.moveTo(-92, 110);
  g.quadraticCurveTo(-88, 58, -30, 52);
  g.lineTo(30, 52);
  g.quadraticCurveTo(88, 58, 92, 110);
  g.fill();
  g.fillStyle = skin;
  g.fillRect(-17, 20, 34, 40);
  oval(-47, -8, 9, 13, skin);
  oval(47, -8, 9, 13, skin);
  oval(0, -12, 46, 56, skin);
  g.fillStyle = hair;
  g.beginPath();
  if (l.style === 0 || l.style === 2) {
    // A short crop; with a bun on top for style 2.
    g.ellipse(0, -26, 48, 46, 0, Math.PI, 0);
    g.quadraticCurveTo(20, -50, -8, -44);
    g.quadraticCurveTo(-36, -42, -48, -26);
  } else if (l.style === 1 || l.style === 3) {
    // A fringe.
    g.ellipse(0, -28, 48, 44, 0, Math.PI, 0);
    g.quadraticCurveTo(0, -52, -48, -28);
  } else if (l.style === 5) {
    // Spikes.
    g.moveTo(-48, -24);
    for (let i = 0; i < 7; i++) {
      g.lineTo(-46 + i * 13.5, -88 - (i % 2) * 10);
      g.lineTo(-38 + i * 13.5, -44);
    }
    g.lineTo(48, -24);
    g.quadraticCurveTo(0, -58, -48, -24);
  }
  g.fill();
  if (l.style === 2) oval(0, -82, 22, 20, hair);
  // Face.
  for (const s of [-1, 1]) {
    oval(s * 18, -10, 7, 8, '#fff');
    oval(s * 18, -9, 4, 5, '#1f2937');
    g.fillStyle = l.style === 4 ? '#4b3a30' : hair;
    g.fillRect(s * 18 - 9, -25, 18, 4);
  }
  g.strokeStyle = 'rgba(60,20,10,0.55)';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(0, -6);
  g.lineTo(-4, 8);
  g.lineTo(3, 9);
  g.stroke();
  if (l.extra === 2) {
    // A beard.
    g.fillStyle = l.style === 4 ? '#4b3a30' : hair;
    g.beginPath();
    g.moveTo(-45, -4);
    g.quadraticCurveTo(-44, 58, 0, 60);
    g.quadraticCurveTo(44, 58, 45, -4);
    g.quadraticCurveTo(34, 16, 0, 13);
    g.quadraticCurveTo(-34, 16, -45, -4);
    g.fill();
  }
  g.strokeStyle = '#b4342d';
  g.lineWidth = 4;
  g.beginPath();
  g.arc(0, 16, 13, 0.25, Math.PI - 0.25);
  g.stroke();
  if (l.extra === 1) {
    g.strokeStyle = '#111827';
    g.lineWidth = 4;
    for (const s of [-1, 1]) {
      g.beginPath();
      g.arc(s * 18, -9, 15, 0, Math.PI * 2);
      g.stroke();
    }
    g.beginPath();
    g.moveTo(-4, -11);
    g.lineTo(4, -11);
    g.stroke();
  } else if (l.extra === 3) {
    // A party hat.
    g.fillStyle = '#22d3ee';
    g.beginPath();
    g.moveTo(0, -128);
    g.lineTo(32, -58);
    g.lineTo(-32, -58);
    g.fill();
    oval(0, -128, 8, 8, '#fde047');
  } else if (l.extra === 4) {
    // Earrings and rosy cheeks.
    for (const s of [-1, 1]) {
      oval(s * 48, 12, 6, 9, '#fde047');
      oval(s * 28, 8, 9, 6, 'rgba(239,68,68,0.4)');
    }
  }
  g.restore();
}

function make(env: TrialEnv): Trial {
  const S = pickStrings(STRINGS, env.locale);
  const b = bandFor(env.level);
  const guests = makeGuests(env.rng, env.level);
  const order = shuffle(env.rng, guests.map((_, i) => i));
  const asked = guests.length * (b.treats ? 2 : 1);
  let phase: 'door' | 'party' = 'door';
  let at = 0;
  let treat = false;
  let left = b.time;
  let opts: number[] = [];
  let gone = new Set<number>();
  let chosen = -1;
  let pause = 0;
  let got = 0;
  let verdict: Verdict | null = null;

  const here = () => guests[phase === 'door' ? at : order[at]!]!;
  const ask = () => {
    const q = here();
    opts = treat ? choices(env.rng, q.treat, guests.map((r) => r.treat), TREATS.length) : choices(env.rng, q.name, guests.map((r) => r.name), NAMES.length);
    gone = new Set();
    chosen = -1;
  };
  const next = () => {
    if (phase === 'party') return;
    at++;
    left = b.time;
    env.beep(440, 40);
    if (at < guests.length) return;
    phase = 'party';
    at = 0;
    // Too warm for coats.
    if (b.swap) for (const q of guests) q.look = { ...q.look, coat: (q.look.coat + 1 + Math.floor(env.rng() * (KINDS.coat - 1))) % KINDS.coat };
    ask();
  };
  const right = () => (treat ? here().treat : here().name);
  const answer = (o: number) => {
    if (pause > 0 || verdict) return;
    chosen = o;
    const ok = o === right();
    if (ok) got++;
    env.beep(ok ? 700 : 200, 100);
    pause = ok ? 0.6 : 1.5;
  };
  const onward = () => {
    if (b.treats && !treat) treat = true;
    else {
      treat = false;
      at++;
    }
    if (at >= guests.length) {
      at = guests.length - 1;
      verdict = { stars: starsFor(asked - got, asked), why: S.why(got, asked) };
    } else ask();
  };

  const card = (ui: Ui) => {
    const { g } = ui;
    ui.box(60, 84, 240, 226, 18, '#6d28d9');
    g.save();
    g.beginPath();
    g.roundRect(60, 84, 240, 226, 18);
    g.clip();
    drawGuest(g, here().look, W / 2, 218, 0.9);
    g.restore();
  };
  return {
    update(dt) {
      if (verdict) return;
      if (phase === 'door') {
        left -= dt;
        if (left <= 0) next();
      } else if (pause > 0) {
        pause -= dt;
        if (pause <= 0) onward();
      }
    },
    render(ui) {
      const { g } = ui;
      ui.text((phase === 'door' ? S.door : S.party)(at + 1, guests.length), W / 2, 66, 14, '#ddd6fe', 'center', undefined, 800);
      card(ui);
      const q = here();
      if (phase === 'door') {
        ui.box(40, 326, W - 80, b.treats ? 92 : 62, 16, '#fff');
        ui.text(S.hi(NAMES[q.name]!), W / 2, 357, 26, '#4c1d95', 'center', W - 100, 800);
        if (b.treats) ui.text(S.want(TREATS[q.treat]!), W / 2, 394, 20, '#4c1d95');
        g.fillStyle = 'rgba(255,255,255,0.15)';
        g.fillRect(40, 436, W - 80, 8);
        g.fillStyle = '#fde047';
        g.fillRect(40, 436, (W - 80) * Math.max(0, left / b.time), 8);
        ui.btn(90, 470, W - 180, 54, S.next, next, { size: 18 });
        return;
      }
      ui.text(treat ? S.what(NAMES[q.name]!) : S.who, W / 2, 338, 20, '#fff', 'center', W - 24, 800);
      opts.forEach((o, i) => {
        const x = 20 + (i % 2) * 164;
        const y = 366 + Math.floor(i / 2) * 84;
        const shown = pause > 0 || !!verdict;
        const fill = shown && o === right() ? '#16a34a' : shown && o === chosen ? '#dc2626' : '#7c3aed';
        ui.btn(x, y, 156, 72, treat ? TREATS[o]! : NAMES[o]!, () => answer(o), { fill, size: treat ? 36 : 21, off: gone.has(o), key: i + 1 });
      });
      for (let i = 0; i < guests.length; i++) {
        g.fillStyle = i < at ? '#fde047' : 'rgba(255,255,255,0.25)';
        g.beginPath();
        g.arc(W / 2 + (i - (guests.length - 1) / 2) * 18, 560, 5, 0, Math.PI * 2);
        g.fill();
      }
    },
    hint() {
      if (phase === 'door' || pause > 0 || gone.size) return false;
      for (const o of opts.filter((q) => q !== right()).slice(0, 2)) gone.add(o);
      return true;
    },
    result: () => verdict,
  };
}

export const spec: IqSpec = {
  id: 'guest-list',
  theme: { bg: '#4c1d95', panel: '#5b21b6', accent: '#fde047', ink: '#f5f3ff' },
  words: (l) => pickStrings(STRINGS, l),
  fresh: true,
  make,
};
