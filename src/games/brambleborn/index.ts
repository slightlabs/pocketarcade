import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { toDifficulty } from '../shared/difficulty';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { STRINGS } from './strings';
import {
  BENCH,
  buy,
  buyXp,
  cap,
  COLS,
  COST,
  createRun,
  enemyArmy,
  FAMILIES,
  famLevel,
  families,
  income,
  isBoss,
  KIND,
  MAX_LEVEL,
  move,
  nextRound,
  onBoard,
  reroll,
  REROLL,
  ROUNDS,
  ROWS,
  sell,
  sellValue,
  SHOP,
  STAR_MULT,
  startBattle,
  stepBattle,
  totalScore,
  BUY_XP,
  XP_TO,
  type BEv,
  type Family,
  type Run,
} from './logic';

export const W = 360;
export const H = 640;
const CW = 64;
const X0 = 20;
const RH = 52;
const Y0 = 54;
const BENCH_Y = 404;
const SHOP_Y = 464;
const BTN_Y = 576;
const FAM_COL: Record<Family, string> = { beast: '#f59e0b', shroom: '#a855f7', ember: '#ef4444', tide: '#0ea5e9', thorn: '#22c55e' };
const FAM_ICON: Record<Family, string> = { beast: '🐾', shroom: '🍄', ember: '🔥', tide: '🌊', thorn: '🌿' };
const TIER_COL = ['', '#94a3b8', '#22c55e', '#3b82f6', '#eab308'];

type Look = { body: string; feat: 'spikes' | 'long' | 'cap' | 'tail' | 'round' | 'wings' | 'beak' | 'pointy' | 'antler' | 'fins' | 'tentacle' | 'leaf'; extra?: string };
const LOOK: Record<string, Look> = {
  hedgehog: { body: '#a16207', feat: 'spikes' },
  rabbit: { body: '#e7e5e4', feat: 'long' },
  puffcap: { body: '#fef3c7', feat: 'cap', extra: '#ef4444' },
  newt: { body: '#fb923c', feat: 'tail' },
  otter: { body: '#92400e', feat: 'round' },
  badger: { body: '#57534e', feat: 'round', extra: '#f5f5f4' },
  toadstool: { body: '#fef3c7', feat: 'cap', extra: '#a855f7' },
  firefly: { body: '#fde047', feat: 'wings' },
  heron: { body: '#e2e8f0', feat: 'beak' },
  bramblecat: { body: '#65a30d', feat: 'pointy' },
  stag: { body: '#b45309', feat: 'antler' },
  morel: { body: '#fde68a', feat: 'cap', extra: '#a16207' },
  salamander: { body: '#dc2626', feat: 'tail' },
  pike: { body: '#64748b', feat: 'fins' },
  owl: { body: '#a8a29e', feat: 'pointy', extra: 'owl' },
  bear: { body: '#78350f', feat: 'round' },
  phoenix: { body: '#f97316', feat: 'wings', extra: '#fde047' },
  kraken: { body: '#7c3aed', feat: 'tentacle' },
  elderoot: { body: '#3f6212', feat: 'leaf' },
  mycelord: { body: '#ccfbf1', feat: 'cap', extra: '#14b8a6' },
};

type Where = 'board' | 'bench';

export default function createBrambleborn(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const diff = () => toDifficulty(ctx.variant());
  const key = () => `brambleborn:save:${diff()}`;
  let r: Run = createRun(Date.now() | 0, diff());
  const restored = new Set<string>();
  let time = 0;
  let sel: { where: Where; i: number } | null = null;
  let drag: { where: Where; i: number; x: number; y: number; moved: boolean } | null = null;
  let floats: { x: number; y: number; text: string; col: string; life: number }[] = [];
  let pops: { x: number; y: number; col: string; life: number; r: number }[] = [];
  let toast: { text: string; col: string; life: number } | null = null;
  let flash: Record<number, number> = {};
  let fast = false;
  let resultT = 0;
  let hits: { x: number; y: number; w: number; h: number; on: () => void; off?: boolean }[] = [];
  let focus = 0;
  let kb = false;
  let ended = false;
  let lastStatus = '';
  let shake = 0;
  const rm = () => ctx.settings.reducedMotion;
  const snd = () => ctx.settings.sound;
  const save = () => {
    if (ended) writeJSON(key(), null);
    else if (r.phase !== 'battle') writeJSON(key(), r);
  };
  const say = (text: string, col = '#f8fafc') => (toast = { text, col, life: 0 });
  const status = () => {
    ctx.onScore(totalScore(r));
    const st = S.status(r.round, r.hp);
    if (st !== lastStatus) {
      lastStatus = st;
      ctx.onStatus?.(st);
    }
  };

  const fieldXY = (x: number, y: number): [number, number] => [X0 + x * CW + CW / 2, Y0 + y * RH + RH / 2];
  const slotXY = (where: Where, i: number): [number, number] => {
    if (where === 'bench') return [12 + i * 56 + 27, BENCH_Y + 25];
    const c = i % COLS;
    const row = Math.floor(i / COLS);
    return fieldXY(c, ROWS + row);
  };
  const slotAt = (x: number, y: number): { where: Where; i: number } | null => {
    if (y >= Y0 + ROWS * RH && y < Y0 + ROWS * 2 * RH && x >= X0 && x < X0 + COLS * CW) {
      const c = Math.floor((x - X0) / CW);
      const row = Math.floor((y - Y0) / RH) - ROWS;
      return { where: 'board', i: row * COLS + c };
    }
    if (y >= BENCH_Y && y < BENCH_Y + 50) {
      const i = Math.floor((x - 12) / 56);
      if (i >= 0 && i < BENCH) return { where: 'bench', i };
    }
    return null;
  };

  // ---- actions --------------------------------------------------------------

  const doBuy = (slot: number) => {
    const kind = r.shop[slot];
    if (!kind) return;
    if (r.gold < COST[KIND[kind]!.tier]!) {
      beep(snd(), 150, 120, 'square', 0.03);
      return;
    }
    const res = buy(r, slot);
    if (!res.ok) {
      say(S.full, '#fca5a5');
      beep(snd(), 150, 120, 'square', 0.03);
      return;
    }
    beep(snd(), 700, 70, 'triangle', 0.04);
    if (res.merged) {
      say(S.merged(S.names[res.merged]!), '#fde047');
      for (let k = 0; k < 4; k++) beep(snd(), 523 * 2 ** (k / 4), 120, 'triangle', 0.05);
      haptic(ctx.settings.vibration, 30);
      for (const where of ['board', 'bench'] as const)
        r[where].forEach((u, i) => {
          if (u && u.kind === res.merged && u.star > 1) {
            const [x, y] = slotXY(where, i);
            pops.push({ x, y, col: '#fde047', life: 0, r: 30 });
          }
        });
    }
    save();
  };

  const tapSlot = (where: Where, i: number) => {
    if (r.phase !== 'shop') return;
    if (sel) {
      if (sel.where === where && sel.i === i) sel = null;
      else {
        if (!move(r, sel, { where, i })) {
          if (where === 'board' && sel.where === 'bench') say(S.capFull, '#fca5a5');
        } else beep(snd(), 520, 50, 'sine', 0.03);
        sel = null;
        save();
      }
    } else if (r[where][i]) {
      sel = { where, i };
      beep(snd(), 880, 30, 'sine', 0.02);
    }
  };

  const doSell = () => {
    if (!sel) return;
    const v = sell(r, sel.where, sel.i);
    if (v) {
      const [x, y] = slotXY(sel.where, sel.i);
      floats.push({ x, y: y - 14, text: `+${v} ●`, col: '#fde047', life: 0 });
      beep(snd(), 400, 90, 'triangle', 0.04);
    }
    sel = null;
    save();
  };

  const fight = () => {
    if (r.phase !== 'shop') return;
    sel = null;
    startBattle(r);
    flash = {};
    for (let k = 0; k < 3; k++) beep(snd(), 196 * (k + 1), 120, 'sawtooth', 0.03);
  };

  const handleB = (evs: BEv[]) => {
    for (const e of evs) {
      if (e.t === 'hit') {
        flash[e.uid] = 0.15;
        const ft = r.fighters.find((x) => x.uid === e.uid);
        if (ft && e.dmg >= 1 && floats.length < 40) {
          const [x, y] = fieldXY(ft.x, ft.y);
          floats.push({ x: x + (Math.random() - 0.5) * 14, y: y - 18, text: `${e.dmg}`, col: ft.side === 0 ? '#fca5a5' : '#fff', life: 0 });
        }
        if (Math.random() < 0.3) beep(snd(), 200 + Math.random() * 200, 25, 'square', 0.012);
      } else if (e.t === 'cast') {
        const ft = r.fighters.find((x) => x.uid === e.uid);
        if (ft) {
          const [x, y] = fieldXY(ft.x, ft.y);
          const col = { heal: '#86efac', blast: '#f97316', shield: '#93c5fd', stun: '#fde047', volley: '#e2e8f0', rage: '#ef4444', none: '#fff' }[e.ability];
          pops.push({ x, y, col, life: 0, r: e.ability === 'blast' ? 44 : 28 });
          beep(snd(), e.ability === 'heal' ? 990 : 330, 140, e.ability === 'heal' ? 'sine' : 'sawtooth', 0.035);
          if (e.ability === 'blast') shake = 0.2;
        }
      } else if (e.t === 'heal') {
        const ft = r.fighters.find((x) => x.uid === e.uid);
        if (ft && e.n > 0) {
          const [x, y] = fieldXY(ft.x, ft.y);
          floats.push({ x, y: y - 20, text: `+${e.n}`, col: '#86efac', life: 0 });
        }
      } else if (e.t === 'die') {
        const ft = r.fighters.find((x) => x.uid === e.uid);
        if (ft) {
          const [x, y] = fieldXY(ft.x, ft.y);
          pops.push({ x, y, col: ft.side === 0 ? '#94a3b8' : '#fbbf24', life: 0, r: 22 });
        }
        beep(snd(), 140, 120, 'triangle', 0.04);
      } else if (e.t === 'end') {
        resultT = 0;
        if (e.won) for (let k = 0; k < 4; k++) beep(snd(), 523 * 2 ** (k / 3), 160, 'triangle', 0.05);
        else {
          beep(snd(), 196, 400, 'sawtooth', 0.05);
          haptic(ctx.settings.vibration, [40, 40, 40]);
          shake = 0.35;
        }
        save();
      }
    }
  };

  const advance = () => {
    nextRound(r);
    floats = [];
    pops = [];
    if (r.phase === 'won' || r.phase === 'lost') {
      writeJSON(key(), null);
      return;
    }
    beep(snd(), 660, 80, 'sine', 0.04);
    save();
  };

  // ---- drawing --------------------------------------------------------------

  const text = (c: CanvasRenderingContext2D, t: string, x: number, y: number, font: string, col: string, align: CanvasTextAlign = 'left', max?: number) => {
    c.font = font;
    c.fillStyle = col;
    c.textAlign = align;
    c.textBaseline = 'middle';
    c.fillText(t, x, y, max);
  };

  const drawCreature = (c: CanvasRenderingContext2D, kind: string, x: number, y: number, s: number, star: number, side: 0 | 1, hurt = 0) => {
    const L = LOOK[kind]!;
    const k = KIND[kind]!;
    const bob = rm() ? 0 : Math.sin(time * 4 + x * 0.1) * 1.2 * s;
    const yy = y + bob;
    const R = 13 * s * (k.tier === 4 ? 1.15 : 1);
    c.fillStyle = 'rgba(0,0,0,0.28)';
    c.beginPath();
    c.ellipse(x, y + R * 0.95, R * 0.95, R * 0.3, 0, 0, Math.PI * 2);
    c.fill();
    // Family aura ring.
    c.strokeStyle = FAM_COL[k.fam];
    c.lineWidth = 2 * s;
    c.beginPath();
    c.ellipse(x, y + R * 0.95, R * 1.05, R * 0.36, 0, 0, Math.PI * 2);
    c.stroke();
    const body = L.body;
    const dark = 'rgba(0,0,0,0.25)';
    // Behind-body features.
    if (L.feat === 'spikes') {
      c.fillStyle = '#78350f';
      for (let a = -2.6; a <= -0.5; a += 0.35) {
        c.beginPath();
        c.moveTo(x + Math.cos(a - 0.15) * R * 0.9, yy + Math.sin(a - 0.15) * R * 0.9);
        c.lineTo(x + Math.cos(a) * R * 1.45, yy + Math.sin(a) * R * 1.45);
        c.lineTo(x + Math.cos(a + 0.15) * R * 0.9, yy + Math.sin(a + 0.15) * R * 0.9);
        c.fill();
      }
    } else if (L.feat === 'wings') {
      const fl = rm() ? 0.5 : Math.abs(Math.sin(time * 14));
      c.fillStyle = L.extra ?? 'rgba(255,255,255,0.7)';
      for (const d of [-1, 1]) {
        c.beginPath();
        c.ellipse(x + d * R * 0.95, yy - R * 0.3, R * 0.75, R * (0.25 + fl * 0.3), d * 0.5, 0, Math.PI * 2);
        c.fill();
      }
    } else if (L.feat === 'tentacle') {
      c.strokeStyle = L.body;
      c.lineWidth = 3.5 * s;
      c.lineCap = 'round';
      for (let t = 0; t < 4; t++) {
        const bx = x + (t - 1.5) * R * 0.45;
        c.beginPath();
        c.moveTo(bx, yy + R * 0.4);
        c.quadraticCurveTo(bx + Math.sin(time * 3 + t) * R * 0.4, yy + R * 0.9, bx + (t - 1.5) * R * 0.25, yy + R * 1.1);
        c.stroke();
      }
      c.lineCap = 'butt';
    } else if (L.feat === 'tail') {
      c.strokeStyle = body;
      c.lineWidth = 4 * s;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(x + R * 0.6, yy + R * 0.4);
      c.quadraticCurveTo(x + R * 1.5, yy + R * 0.5 + Math.sin(time * 5) * 2, x + R * 1.5, yy - R * 0.3);
      c.stroke();
      c.lineCap = 'butt';
    } else if (L.feat === 'leaf') {
      c.fillStyle = '#65a30d';
      for (let t = 0; t < 5; t++) {
        const a = -Math.PI / 2 + (t - 2) * 0.5;
        c.beginPath();
        c.ellipse(x + Math.cos(a) * R * 1.05, yy + Math.sin(a) * R * 1.05, R * 0.5, R * 0.25, a, 0, Math.PI * 2);
        c.fill();
      }
    }
    // Body.
    c.fillStyle = body;
    c.beginPath();
    if (L.feat === 'fins') c.ellipse(x, yy, R * 1.2, R * 0.8, 0, 0, Math.PI * 2);
    else c.arc(x, yy, R, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = dark;
    c.beginPath();
    c.ellipse(x, yy + R * 0.45, R * 0.75, R * 0.4, 0, 0, Math.PI);
    c.fill();
    if (hurt > 0) {
      c.fillStyle = 'rgba(255,255,255,0.55)';
      c.beginPath();
      c.arc(x, yy, R, 0, Math.PI * 2);
      c.fill();
    }
    // Head features.
    switch (L.feat) {
      case 'long':
        c.fillStyle = body;
        for (const d of [-1, 1]) {
          c.beginPath();
          c.ellipse(x + d * R * 0.35, yy - R * 1.15, R * 0.22, R * 0.65, d * 0.15, 0, Math.PI * 2);
          c.fill();
        }
        c.fillStyle = '#fda4af';
        for (const d of [-1, 1]) {
          c.beginPath();
          c.ellipse(x + d * R * 0.35, yy - R * 1.15, R * 0.1, R * 0.45, d * 0.15, 0, Math.PI * 2);
          c.fill();
        }
        break;
      case 'round':
        c.fillStyle = body;
        for (const d of [-1, 1]) {
          c.beginPath();
          c.arc(x + d * R * 0.7, yy - R * 0.75, R * 0.32, 0, Math.PI * 2);
          c.fill();
        }
        if (L.extra) {
          c.fillStyle = L.extra;
          c.beginPath();
          c.ellipse(x, yy - R * 0.3, R * 0.18, R * 0.75, 0, 0, Math.PI * 2);
          c.fill();
        }
        break;
      case 'pointy':
        c.fillStyle = body;
        for (const d of [-1, 1]) {
          c.beginPath();
          c.moveTo(x + d * R * 0.25, yy - R * 0.85);
          c.lineTo(x + d * R * 0.75, yy - R * 1.35);
          c.lineTo(x + d * R * 0.85, yy - R * 0.5);
          c.fill();
        }
        break;
      case 'antler':
        c.strokeStyle = '#fde68a';
        c.lineWidth = 2.2 * s;
        for (const d of [-1, 1]) {
          c.beginPath();
          c.moveTo(x + d * R * 0.4, yy - R * 0.8);
          c.lineTo(x + d * R * 0.8, yy - R * 1.6);
          c.moveTo(x + d * R * 0.6, yy - R * 1.2);
          c.lineTo(x + d * R * 1.1, yy - R * 1.3);
          c.moveTo(x + d * R * 0.7, yy - R * 1.4);
          c.lineTo(x + d * R * 0.5, yy - R * 1.8);
          c.stroke();
        }
        break;
      case 'cap':
        c.fillStyle = L.extra!;
        c.beginPath();
        c.ellipse(x, yy - R * 0.45, R * 1.25, R * 0.8, 0, Math.PI, 0);
        c.fill();
        c.fillStyle = 'rgba(255,255,255,0.85)';
        for (const [dx, dy, rr] of [
          [-0.55, -0.75, 0.18],
          [0.3, -0.95, 0.15],
          [0.75, -0.6, 0.12],
        ]) {
          c.beginPath();
          c.arc(x + dx! * R, yy + dy! * R, rr! * R, 0, Math.PI * 2);
          c.fill();
        }
        break;
      case 'beak':
        c.fillStyle = '#f59e0b';
        c.beginPath();
        c.moveTo(x + R * 0.6, yy - R * 0.2);
        c.lineTo(x + R * 1.5, yy);
        c.lineTo(x + R * 0.6, yy + R * 0.15);
        c.fill();
        break;
      case 'fins':
        c.fillStyle = '#475569';
        c.beginPath();
        c.moveTo(x - R * 0.2, yy - R * 0.7);
        c.lineTo(x + R * 0.4, yy - R * 1.25);
        c.lineTo(x + R * 0.6, yy - R * 0.65);
        c.fill();
        c.beginPath();
        c.moveTo(x - R * 1.1, yy);
        c.lineTo(x - R * 1.6, yy - R * 0.5);
        c.lineTo(x - R * 1.6, yy + R * 0.5);
        c.fill();
        break;
      default:
        break;
    }
    // Face: enemies glare, yours smile.
    const ey = L.feat === 'cap' ? yy + R * 0.05 : yy - R * 0.15;
    const big = L.extra === 'owl';
    c.fillStyle = big ? '#fde047' : '#fff';
    for (const d of [-1, 1]) {
      c.beginPath();
      c.arc(x + d * R * 0.35, ey, R * (big ? 0.3 : 0.2), 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = '#111827';
    for (const d of [-1, 1]) {
      c.beginPath();
      c.arc(x + d * R * 0.35, ey + R * 0.03, R * (big ? 0.14 : 0.1), 0, Math.PI * 2);
      c.fill();
    }
    if (side === 1) {
      c.strokeStyle = '#111827';
      c.lineWidth = 1.5 * s;
      for (const d of [-1, 1]) {
        c.beginPath();
        c.moveTo(x + d * R * 0.15, ey - R * 0.2);
        c.lineTo(x + d * R * 0.55, ey - R * 0.32);
        c.stroke();
      }
    }
    c.strokeStyle = '#111827';
    c.lineWidth = 1.3 * s;
    c.beginPath();
    if (side === 0) c.arc(x, ey + R * 0.25, R * 0.18, 0.2, Math.PI - 0.2);
    else {
      c.moveTo(x - R * 0.15, ey + R * 0.4);
      c.lineTo(x + R * 0.15, ey + R * 0.4);
    }
    c.stroke();
    // Stars.
    if (star > 1) {
      const sc = star === 3 ? '#fde047' : '#e2e8f0';
      for (let k2 = 0; k2 < star; k2++) text(c, '★', x + (k2 - (star - 1) / 2) * 9 * s, y - R - 10 * s, `900 ${Math.round(10 * s)}px system-ui, sans-serif`, sc, 'center');
    }
  };

  const bar = (c: CanvasRenderingContext2D, x: number, y: number, w: number, f: number, col: string, h = 4) => {
    c.fillStyle = 'rgba(0,0,0,0.6)';
    c.fillRect(x, y, w, h);
    c.fillStyle = col;
    c.fillRect(x, y, Math.max(0, w * Math.min(1, f)), h);
  };

  const button = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, label: string, col: string, on: () => void, off = false) => {
    c.globalAlpha = off ? 0.45 : 1;
    c.fillStyle = col;
    roundRectPath(c, x, y, w, h, 10);
    c.fill();
    c.fillStyle = 'rgba(255,255,255,0.15)';
    roundRectPath(c, x, y, w, h / 2, 10);
    c.fill();
    if (kb && hits.length === focus) {
      c.strokeStyle = '#fff';
      c.lineWidth = 3;
      roundRectPath(c, x, y, w, h, 10);
      c.stroke();
    }
    text(c, label, x + w / 2, y + h / 2 + 1, '900 14px system-ui, sans-serif', '#fff', 'center', w - 8);
    c.globalAlpha = 1;
    hits.push({ x, y, w, h, on, off });
  };

  const render = () => {
    const c = prepareContext(ctx.canvas, W, H);
    if (!c) return;
    hits = [];
    c.save();
    if (shake > 0 && !rm()) c.translate((Math.random() - 0.5) * 6 * shake * 3, (Math.random() - 0.5) * 6 * shake * 3);
    // Forest backdrop.
    const bg = c.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#052e16');
    bg.addColorStop(0.55, '#14532d');
    bg.addColorStop(1, '#1c1917');
    c.fillStyle = bg;
    c.fillRect(-10, -10, W + 20, H + 20);
    for (let k = 0; k < 9; k++) {
      const tx = (k * 47 + 13) % W;
      c.fillStyle = 'rgba(2,44,34,0.7)';
      c.beginPath();
      c.moveTo(tx - 22, Y0 + 8);
      c.lineTo(tx, Y0 - 40 - (k % 3) * 10);
      c.lineTo(tx + 22, Y0 + 8);
      c.fill();
    }
    // Fireflies drifting.
    if (!rm())
      for (let k = 0; k < 10; k++) {
        const fx = (k * 71 + Math.sin(time * 0.5 + k) * 30 + W) % W;
        const fy = Y0 + ((k * 53 + time * 6) % (ROWS * 2 * RH));
        c.fillStyle = `rgba(253,224,71,${0.25 + 0.25 * Math.sin(time * 3 + k)})`;
        c.beginPath();
        c.arc(fx, fy, 1.6, 0, Math.PI * 2);
        c.fill();
      }
    // Field.
    for (let row = 0; row < ROWS * 2; row++)
      for (let col = 0; col < COLS; col++) {
        const x = X0 + col * CW;
        const y = Y0 + row * RH;
        const mine = row >= ROWS;
        c.fillStyle = (row + col) % 2 ? (mine ? 'rgba(74,222,128,0.2)' : 'rgba(248,113,113,0.14)') : mine ? 'rgba(74,222,128,0.12)' : 'rgba(248,113,113,0.08)';
        c.fillRect(x + 1, y + 1, CW - 2, RH - 2);
      }
    c.strokeStyle = 'rgba(253,224,71,0.35)';
    c.setLineDash([6, 6]);
    c.beginPath();
    c.moveTo(X0, Y0 + ROWS * RH);
    c.lineTo(X0 + COLS * CW, Y0 + ROWS * RH);
    c.stroke();
    c.setLineDash([]);
    const fighting = r.phase === 'battle' || r.phase === 'result';
    if (fighting) {
      // Fighters, back to front.
      const order = [...r.fighters].filter((f) => f.hp > 0).sort((a, b) => a.y - b.y);
      for (const f of order) {
        const [x, y] = fieldXY(f.x, f.y);
        drawCreature(c, f.kind, x, y, 1, f.star, f.side, flash[f.uid] ?? 0);
        const R = 13 * (KIND[f.kind]!.tier === 4 ? 1.15 : 1);
        bar(c, x - 18, y + R + 3, 36, f.hp / f.max, f.side === 0 ? '#22c55e' : '#ef4444');
        if (f.shield > 0) bar(c, x - 18, y + R + 3, 36, f.shield / f.max, 'rgba(147,197,253,0.9)', 2);
        bar(c, x - 18, y + R + 8, 36, f.mana / KIND[f.kind]!.mana, '#60a5fa', 2);
        if (f.stun > 0) text(c, '💫', x, y - R - 6, '12px system-ui, sans-serif', '#fff', 'center');
        if (f.rage > 0 && !rm()) {
          c.strokeStyle = 'rgba(239,68,68,0.7)';
          c.lineWidth = 2;
          c.beginPath();
          c.arc(x, y, R + 4 + Math.sin(time * 20) * 1.5, 0, Math.PI * 2);
          c.stroke();
        }
      }
      for (const s of r.shots) {
        const [ax, ay] = fieldXY(s.x, s.y);
        const [bx, by] = fieldXY(s.tx, s.ty);
        const px = ax + (bx - ax) * s.t;
        const py = ay + (by - ay) * s.t - Math.sin(s.t * Math.PI) * 14;
        if (s.kind === 'arrow') {
          c.strokeStyle = '#fef3c7';
          c.lineWidth = 2;
          const a = Math.atan2(by - ay, bx - ax);
          c.beginPath();
          c.moveTo(px - Math.cos(a) * 7, py - Math.sin(a) * 7);
          c.lineTo(px, py);
          c.stroke();
        } else {
          c.fillStyle = s.kind === 'bolt' ? '#f97316' : '#d8b4fe';
          c.beginPath();
          c.arc(px, py, 3.5, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = 'rgba(255,255,255,0.7)';
          c.beginPath();
          c.arc(px, py, 1.5, 0, Math.PI * 2);
          c.fill();
        }
      }
    } else {
      // Shop phase: preview the enemy army and draw your formation.
      for (const e of enemyArmy(r)) {
        const p = { x: COLS - 1 - (e.slot % COLS), y: ROWS - 1 - Math.floor(e.slot / COLS) };
        const [x, y] = fieldXY(p.x, p.y);
        c.globalAlpha = 0.75;
        drawCreature(c, e.kind, x, y, 0.9, e.star, 1);
        c.globalAlpha = 1;
      }
      r.board.forEach((u, i) => {
        const [x, y] = slotXY('board', i);
        if (kb) {
          if (hits.length === focus) {
            c.strokeStyle = '#fff';
            c.lineWidth = 3;
            c.strokeRect(x - CW / 2 + 2, y - RH / 2 + 2, CW - 4, RH - 4);
          }
        }
        hits.push({ x: x - CW / 2, y: y - RH / 2, w: CW, h: RH, on: () => tapSlot('board', i) });
        if (!u || (drag && drag.moved && drag.where === 'board' && drag.i === i)) return;
        if (sel && sel.where === 'board' && sel.i === i) {
          c.strokeStyle = '#fde047';
          c.lineWidth = 3;
          roundRectPath(c, x - CW / 2 + 3, y - RH / 2 + 3, CW - 6, RH - 6, 8);
          c.stroke();
        }
        drawCreature(c, u.kind, x, y + 2, 1, u.star, 0);
      });
    }
    // HUD.
    c.fillStyle = 'rgba(2,6,23,0.75)';
    c.fillRect(-10, -10, W + 20, Y0 - 4 + 10);
    text(c, S.round(r.round, ROUNDS), 10, 16, '900 14px Georgia, serif', '#fde68a');
    if (isBoss(r.round)) text(c, S.boss, 10, 36, '900 11px system-ui, sans-serif', '#f87171');
    text(c, `♥ ${r.hp}`, 128, 16, '900 15px system-ui, sans-serif', r.hp <= 8 ? '#f87171' : '#fca5a5');
    text(c, `● ${r.gold}`, 128, 36, '900 15px system-ui, sans-serif', '#fde047');
    text(c, S.level(r.level), W - 10, 14, '900 13px system-ui, sans-serif', '#a7f3d0', 'right');
    if (r.level < MAX_LEVEL) bar(c, W - 90, 24, 80, r.xp / XP_TO[r.level]!, '#34d399', 5);
    text(c, S.board(onBoard(r).length, cap(r)), W - 10, 40, '700 10px system-ui, sans-serif', onBoard(r).length < cap(r) && r.phase === 'shop' ? '#fde047' : '#cbd5e1', 'right');
    if (r.streak >= 2 || r.streak <= -2) text(c, `${r.streak > 0 ? '🔥' : '❄'}${Math.abs(r.streak)}`, 196, 26, '800 12px system-ui, sans-serif', '#fff', 'center');
    // Family strip.
    const fams = families(onBoard(r));
    let fx = 12;
    for (const fam of FAMILIES) {
      const n = fams[fam];
      if (!n) continue;
      const lv = famLevel(n);
      c.fillStyle = lv ? FAM_COL[fam] : 'rgba(255,255,255,0.1)';
      c.globalAlpha = lv ? 0.9 : 1;
      roundRectPath(c, fx, BENCH_Y - 28, 63, 22, 11);
      c.fill();
      c.globalAlpha = 1;
      text(c, `${FAM_ICON[fam]} ${n}/${n >= 2 ? 4 : 2}`, fx + 31.5, BENCH_Y - 16, '800 11px system-ui, sans-serif', '#fff', 'center');
      fx += 67;
    }
    // Bench.
    r.bench.forEach((u, i) => {
      const x = 12 + i * 56;
      c.fillStyle = 'rgba(0,0,0,0.35)';
      roundRectPath(c, x, BENCH_Y, 52, 50, 10);
      c.fill();
      if (sel && sel.where === 'bench' && sel.i === i) {
        c.strokeStyle = '#fde047';
        c.lineWidth = 3;
        c.stroke();
      } else if (kb && hits.length === focus && r.phase === 'shop') {
        c.strokeStyle = '#fff';
        c.lineWidth = 3;
        c.stroke();
      }
      if (r.phase === 'shop') hits.push({ x, y: BENCH_Y, w: 52, h: 50, on: () => tapSlot('bench', i) });
      if (u && !(drag && drag.moved && drag.where === 'bench' && drag.i === i)) drawCreature(c, u.kind, x + 26, BENCH_Y + 28, 0.82, u.star, 0);
    });
    // Shop or unit info.
    const selU = sel ? r[sel.where][sel.i] : null;
    if (r.phase === 'shop' && selU) {
      const k = KIND[selU.kind]!;
      c.fillStyle = 'rgba(15,23,42,0.92)';
      roundRectPath(c, 10, SHOP_Y, W - 20, 104, 12);
      c.fill();
      c.strokeStyle = FAM_COL[k.fam];
      c.lineWidth = 2;
      c.stroke();
      drawCreature(c, selU.kind, 46, SHOP_Y + 52, 1.3, selU.star, 0);
      text(c, `${S.names[selU.kind]} ${'★'.repeat(selU.star)}`, 84, SHOP_Y + 18, '900 15px system-ui, sans-serif', '#fff', 'left', 160);
      text(c, `${FAM_ICON[k.fam]} ${S.fams[k.fam]} · ${S.famBonus[k.fam]}`, 84, SHOP_Y + 38, '700 10px system-ui, sans-serif', FAM_COL[k.fam], 'left', 170);
      const m = STAR_MULT[selU.star]!;
      text(c, `♥ ${Math.round(k.hp * m)}  ⚔ ${Math.round(k.atk * m)}  ${k.range > 1 ? '🏹' : '🗡'} ${k.range}`, 84, SHOP_Y + 58, '800 11px system-ui, sans-serif', '#e2e8f0', 'left', 170);
      text(c, `✨ ${S.abilities[k.ability]}`, 84, SHOP_Y + 78, '600 10px system-ui, sans-serif', '#93c5fd', 'left', 170);
      button(c, W - 104, SHOP_Y + 30, 86, 44, S.sell(sellValue(selU)), '#b91c1c', doSell);
    } else {
      for (let i = 0; i < SHOP; i++) {
        const kind = r.shop[i];
        const x = 12 + i * 68;
        c.fillStyle = 'rgba(0,0,0,0.4)';
        roundRectPath(c, x, SHOP_Y, 64, 104, 10);
        c.fill();
        if (!kind || r.phase !== 'shop') {
          if (kind) {
            c.globalAlpha = 0.3;
            drawCreature(c, kind, x + 32, SHOP_Y + 46, 1, 1, 0);
            c.globalAlpha = 1;
          }
          continue;
        }
        const k = KIND[kind]!;
        const cost = COST[k.tier]!;
        const owned = [...r.board, ...r.bench].filter((u) => u && u.kind === kind && u.star === 1).length;
        c.fillStyle = TIER_COL[k.tier]!;
        c.globalAlpha = 0.25;
        roundRectPath(c, x, SHOP_Y, 64, 104, 10);
        c.fill();
        c.globalAlpha = 1;
        c.strokeStyle = owned >= 2 ? '#fde047' : TIER_COL[k.tier]!;
        c.lineWidth = owned >= 2 && !rm() ? 2 + Math.sin(time * 6) : 2;
        roundRectPath(c, x, SHOP_Y, 64, 104, 10);
        c.stroke();
        if (kb && hits.length === focus) {
          c.strokeStyle = '#fff';
          c.lineWidth = 3;
          c.stroke();
        }
        drawCreature(c, kind, x + 32, SHOP_Y + 44, 1, 1, 0);
        text(c, S.names[kind]!, x + 32, SHOP_Y + 74, '800 10px system-ui, sans-serif', '#fff', 'center', 60);
        text(c, `${FAM_ICON[k.fam]}`, x + 12, SHOP_Y + 92, '10px system-ui, sans-serif', '#fff', 'center');
        text(c, `● ${cost}`, x + 52, SHOP_Y + 92, '900 12px system-ui, sans-serif', r.gold >= cost ? '#fde047' : '#f87171', 'right');
        if (owned) text(c, '•'.repeat(owned), x + 32, SHOP_Y + 12, '900 14px system-ui, sans-serif', '#fde047', 'center');
        hits.push({ x, y: SHOP_Y, w: 64, h: 104, on: () => doBuy(i) });
      }
    }
    // Buttons.
    if (r.phase === 'shop') {
      button(c, 8, BTN_Y, 100, 52, S.levelUp(BUY_XP), '#047857', () => {
        if (buyXp(r)) {
          beep(snd(), 600, 100, 'triangle', 0.04);
          save();
        }
      }, r.gold < BUY_XP || r.level >= MAX_LEVEL);
      button(c, 114, BTN_Y, 100, 52, S.reroll(REROLL), '#6d28d9', () => {
        if (reroll(r)) {
          sel = null;
          beep(snd(), 500, 60, 'triangle', 0.03);
          save();
        }
      }, r.gold < REROLL);
      button(c, 220, BTN_Y, 132, 52, `⚔ ${S.fight}`, '#dc2626', fight);
    } else if (r.phase === 'battle') {
      button(c, 220, BTN_Y, 132, 52, fast ? '▶▶ 2×' : '▶ 1×', '#334155', () => (fast = !fast));
    }
    if (r.phase === 'shop' && r.round === 1 && !onBoard(r).length && r.bench.every((u) => !u)) {
      c.fillStyle = 'rgba(2,6,23,0.8)';
      roundRectPath(c, 14, Y0 + ROWS * RH + 20, W - 28, 60, 12);
      c.fill();
      c.font = '700 11px system-ui, sans-serif';
      const words = S.hint.split(' ');
      let line = '';
      let ly = Y0 + ROWS * RH + 36;
      for (const w of words) {
        if (c.measureText(line + w).width > W - 50) {
          text(c, line.trim(), W / 2, ly, '700 11px system-ui, sans-serif', '#f8fafc', 'center');
          line = '';
          ly += 15;
        }
        line += w + ' ';
      }
      text(c, line.trim(), W / 2, ly, '700 11px system-ui, sans-serif', '#f8fafc', 'center');
    }
    // Dragged unit follows the finger.
    if (drag && drag.moved) {
      const u = r[drag.where][drag.i];
      if (u) drawCreature(c, u.kind, drag.x, drag.y - 10, 1.1, u.star, 0);
    }
    for (const p of pops) {
      c.globalAlpha = Math.max(0, 1 - p.life);
      c.strokeStyle = p.col;
      c.lineWidth = 3;
      c.beginPath();
      c.arc(p.x, p.y, p.r * (0.4 + p.life), 0, Math.PI * 2);
      c.stroke();
    }
    for (const f of floats) {
      c.globalAlpha = Math.max(0, 1 - f.life);
      c.font = '900 12px system-ui, sans-serif';
      c.lineWidth = 3;
      c.strokeStyle = 'rgba(0,0,0,0.7)';
      c.textAlign = 'center';
      c.strokeText(f.text, f.x, f.y - f.life * 20);
      text(c, f.text, f.x, f.y - f.life * 20, '900 12px system-ui, sans-serif', f.col, 'center');
    }
    c.globalAlpha = 1;
    if (toast) {
      c.globalAlpha = Math.min(1, 2.5 - toast.life);
      c.fillStyle = 'rgba(2,6,23,0.85)';
      roundRectPath(c, 30, Y0 + ROWS * RH - 18, W - 60, 36, 12);
      c.fill();
      text(c, toast.text, W / 2, Y0 + ROWS * RH, '800 13px system-ui, sans-serif', toast.col, 'center', W - 70);
      c.globalAlpha = 1;
    }
    c.restore();
    if (r.phase === 'result' && resultT > 0.6) {
      c.fillStyle = 'rgba(2,6,23,0.72)';
      c.fillRect(0, 0, W, H);
      text(c, r.lastWon ? S.won : S.lost, W / 2, 220, '900 34px Georgia, serif', r.lastWon ? '#fde047' : '#f87171', 'center');
      if (!r.lastWon) text(c, S.dmg(r.lastDmg), W / 2, 260, '900 20px system-ui, sans-serif', '#fca5a5', 'center');
      if (r.hp > 0 && !(r.round >= ROUNDS && r.lastWon)) {
        const inc = income(r);
        text(c, S.income(inc.base, inc.win, inc.interest, inc.streak), W / 2, 294, '800 13px system-ui, sans-serif', '#fde047', 'center', W - 24);
      }
      const done = r.hp <= 0 || (r.round >= ROUNDS && r.lastWon);
      button(c, 70, 330, W - 140, 54, done ? S.finish : S.next, '#2563eb', () => {
        advance();
        if (r.phase === 'won' || r.phase === 'lost') finish();
      });
    }
    if (r.phase === 'won' || r.phase === 'lost') {
      c.fillStyle = 'rgba(2,6,23,0.85)';
      c.fillRect(0, 0, W, H);
      text(c, r.phase === 'won' ? S.gameWon : S.gameLost, W / 2, 260, '900 26px Georgia, serif', r.phase === 'won' ? '#fde047' : '#f87171', 'center', W - 20);
      text(c, S.total(totalScore(r)), W / 2, 300, '800 16px system-ui, sans-serif', '#e2e8f0', 'center');
    }
  };

  const finish = () => {
    if (ended) return;
    ended = true;
    writeJSON(key(), null);
    ctx.onShareText?.(S.share(r.round, r.phase === 'won', totalScore(r)));
    loop.stop();
    render();
    ctx.onGameOver(totalScore(r));
  };

  const update = (dt: number) => {
    time += dt;
    if (r.phase === 'battle') {
      const steps = fast ? 2 : 1;
      for (let k = 0; k < steps && r.phase === 'battle'; k++) handleB(stepBattle(r, Math.min(dt, 1 / 30)));
    }
    if (r.phase === 'result') resultT += dt;
    for (const id of Object.keys(flash)) {
      flash[+id]! -= dt;
      if (flash[+id]! <= 0) delete flash[+id];
    }
    for (const f of floats) f.life += dt * 1.1;
    floats = floats.filter((f) => f.life < 1);
    for (const p of pops) p.life += dt * 2.2;
    pops = pops.filter((p) => p.life < 1);
    if (toast) {
      toast.life += dt;
      if (toast.life > 2.5) toast = null;
    }
    shake = Math.max(0, shake - dt);
    status();
  };

  const loop = createLoop(update, render, 1 / 60);

  const adopt = (saved: Run) => {
    r = saved;
    r.fighters = r.phase === 'result' ? r.fighters : [];
    r.shots = [];
  };
  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    const k = key();
    const saved = restored.has(k) ? null : readJSON<Run | null>(k, null);
    restored.add(k);
    if (saved && Array.isArray(saved.board) && saved.board.length === COLS * ROWS && (saved.phase === 'shop' || saved.phase === 'result')) adopt(saved);
    else {
      r = createRun(Date.now() | 0, diff());
      writeJSON(k, null);
    }
    sel = null;
    drag = null;
    floats = [];
    pops = [];
    toast = null;
    ended = false;
    fast = false;
    resultT = 1;
    lastStatus = '';
    status();
    render();
  };
  reset();
  if (import.meta.env.DEV) Object.assign(window, { __bramble: () => r });

  return {
    start: () => loop.start(),
    pause: () => {
      loop.stop();
      save();
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (!loop.running || ended) return;
      if (a.type === 'pointer') {
        kb = false;
        if (a.phase === 'down') {
          const slot = r.phase === 'shop' ? slotAt(a.x, a.y) : null;
          if (slot && r[slot.where][slot.i]) {
            drag = { ...slot, x: a.x, y: a.y, moved: false };
            return;
          }
          for (let i = hits.length - 1; i >= 0; i--) {
            const h = hits[i]!;
            if (a.x >= h.x && a.x <= h.x + h.w && a.y >= h.y && a.y <= h.y + h.h) {
              if (!h.off) h.on();
              return;
            }
          }
          if (r.phase === 'shop' && !slot) sel = null;
        } else if (a.phase === 'move' && drag) {
          if (Math.hypot(a.x - drag.x, a.y - drag.y) > 8) drag.moved = true;
          drag.x = a.x;
          drag.y = a.y;
        } else if (a.phase === 'up' && drag) {
          const d = drag;
          drag = null;
          const to = slotAt(a.x, a.y);
          if (d.moved) {
            if (to && !(to.where === d.where && to.i === d.i)) {
              sel = { where: d.where, i: d.i };
              tapSlot(to.where, to.i);
            }
            sel = null;
          } else tapSlot(d.where, d.i);
        }
        return;
      }
      kb = true;
      if (a.type === 'direction' && a.pressed) {
        const n = Math.max(1, hits.length);
        const step = a.dir === 'left' ? -1 : a.dir === 'right' ? 1 : a.dir === 'up' ? -5 : 5;
        focus = (((focus + step) % n) + n) % n;
      } else if (a.type === 'primary') {
        const h = hits[Math.min(focus, hits.length - 1)];
        if (h && !h.off) h.on();
      } else if (a.type === 'key') {
        if (a.key === 'q' && r.phase === 'shop') reroll(r);
        else if (a.key === 'e' && r.phase === 'shop') buyXp(r);
      }
    },
    dispose: () => {
      loop.stop();
      save();
    },
  };
}
