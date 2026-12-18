import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { toDifficulty } from '../shared/difficulty';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { STRINGS } from './strings';
import {
  ACCEPTS,
  bulldoze,
  buildStation,
  buyTrain,
  COLS,
  COST,
  createRail,
  deadline,
  goal,
  idx,
  indAt,
  inside,
  layTrack,
  MAKES,
  MAPS,
  months,
  ROWS,
  score,
  sellTrain,
  stationAt,
  step,
  trainXY,
  YEARS,
  type Cargo,
  type Ev,
  type Ind,
  type Rail,
  type Station,
} from './logic';

export const W = 360;
export const H = 640;
const CS = 30;
const TOP = 56;
const BAR = TOP + ROWS * CS; // 536
const CARGO_COL: Record<Cargo, string> = { grain: '#facc15', wood: '#a16207', ore: '#64748b', flour: '#fef3c7', planks: '#f59e0b', steel: '#93c5fd' };
const SPEEDS = [0, 1, 2, 4];

interface Save {
  g: Rail;
  total: number;
}

export default function createIronvale(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const diff = () => toDifficulty(ctx.variant());
  const key = () => `ironvale:save:${diff()}`;
  let g: Rail = createRail(Date.now() | 0, diff(), 0);
  let total = 0;
  const restored = new Set<string>();
  let tool = 0;
  let speedI = 1;
  let pickA: Station | null = null;
  let cursor = { c: 5, r: 7 };
  let lastCell: { c: number; r: number } | null = null;
  let dragging = false;
  let time = 0;
  let floats: { x: number; y: number; text: string; col: string; life: number }[] = [];
  let smoke: { x: number; y: number; life: number; s: number }[] = [];
  let toast: { text: string; col: string; life: number } | null = null;
  let info: Ind | null = null;
  let btn: { x: number; y: number; w: number; h: number; on: () => void } | null = null;
  let kb = false;
  let ended = false;
  let lastStatus = '';
  let saveT = 0;
  const rm = () => ctx.settings.reducedMotion;
  const snd = () => ctx.settings.sound;
  const save = () => writeJSON(key(), ended ? null : ({ g, total } satisfies Save));
  const say = (text: string, col = '#f8fafc') => (toast = { text, col, life: 0 });
  const status = () => {
    ctx.onScore(total + score(g));
    const st = S.status(S.maps[g.map]!, g.delivered, goal(g));
    if (st !== lastStatus) {
      lastStatus = st;
      ctx.onStatus?.(st);
    }
  };

  const handle = (evs: Ev[]) => {
    for (const e of evs) {
      if (e.t === 'pay') {
        floats.push({ x: e.c * CS + CS / 2, y: TOP + e.r * CS, text: `+$${e.v}`, col: CARGO_COL[e.cargo], life: 0 });
        beep(snd(), 1100 + Math.min(600, e.v * 3), 80, 'triangle', 0.035);
      } else if (e.t === 'month') {
        if (g.trains.length && months(g) % 12 === 0) say(S.upkeep(g.trains.length * COST.upkeep), '#cbd5e1');
        save();
      } else if (e.t === 'won') {
        for (let k = 0; k < 5; k++) beep(snd(), 523 * 2 ** (k / 4), 200, 'triangle', 0.05);
        haptic(ctx.settings.vibration, [40, 40, 80]);
        save();
      } else if (e.t === 'lost') {
        beep(snd(), 110, 700, 'sawtooth', 0.06);
        save();
      }
    }
  };

  // ---- drawing ------------------------------------------------------------

  const text = (c: CanvasRenderingContext2D, t: string, x: number, y: number, font: string, col: string, align: CanvasTextAlign = 'left', max?: number) => {
    c.font = font;
    c.fillStyle = col;
    c.textAlign = align;
    c.textBaseline = 'middle';
    c.fillText(t, x, y, max);
  };

  const hash = (a: number, b: number) => {
    let h = Math.imul(a, 374761393) + Math.imul(b, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return (h ^ (h >>> 16)) >>> 0;
  };

  const tile = (c: CanvasRenderingContext2D, col: number, row: number) => {
    const x = col * CS;
    const y = TOP + row * CS;
    const t = g.terrain[idx(col, row)];
    const h = hash(col, row);
    c.fillStyle = (col + row) % 2 ? '#86c46b' : '#7fbf63';
    c.fillRect(x, y, CS, CS);
    if (t === 'grass') {
      if (h % 4 === 0) {
        c.fillStyle = '#6aa84f';
        c.fillRect(x + (h % 20) + 4, y + ((h >>> 5) % 20) + 4, 2, 4);
      }
      if (h % 9 === 1) {
        c.fillStyle = '#fef08a';
        c.fillRect(x + ((h >>> 3) % 22) + 4, y + ((h >>> 8) % 22) + 4, 2, 2);
      }
    } else if (t === 'water') {
      c.fillStyle = '#3b82f6';
      c.fillRect(x, y, CS, CS);
      c.strokeStyle = 'rgba(191,219,254,0.6)';
      c.lineWidth = 1.2;
      for (let k = 0; k < 2; k++) {
        const wy = y + 9 + k * 12 + Math.sin(time * 1.5 + col + k) * 1.5;
        c.beginPath();
        c.moveTo(x + 5, wy);
        c.quadraticCurveTo(x + 10, wy - 3, x + 15, wy);
        c.quadraticCurveTo(x + 20, wy + 3, x + 25, wy);
        c.stroke();
      }
      // Shores.
      c.fillStyle = '#d6c08a';
      if (inside(col - 1, row) && g.terrain[idx(col - 1, row)] !== 'water') c.fillRect(x, y, 3, CS);
      if (inside(col + 1, row) && g.terrain[idx(col + 1, row)] !== 'water') c.fillRect(x + CS - 3, y, 3, CS);
    } else if (t === 'forest') {
      for (let k = 0; k < 3; k++) {
        const tx = x + 7 + ((h >>> (k * 4)) % 16);
        const ty = y + 10 + ((h >>> (k * 5 + 2)) % 14);
        c.fillStyle = '#7c4a1e';
        c.fillRect(tx - 1, ty + 4, 2, 4);
        c.fillStyle = k % 2 ? '#166534' : '#15803d';
        c.beginPath();
        c.moveTo(tx, ty - 9);
        c.lineTo(tx + 6, ty + 5);
        c.lineTo(tx - 6, ty + 5);
        c.closePath();
        c.fill();
      }
    } else if (t === 'hill') {
      c.fillStyle = '#a8a29e';
      c.beginPath();
      c.moveTo(x + 2, y + CS - 3);
      c.lineTo(x + 12, y + 6);
      c.lineTo(x + 20, y + 14);
      c.lineTo(x + 24, y + 10);
      c.lineTo(x + CS - 1, y + CS - 3);
      c.closePath();
      c.fill();
      c.fillStyle = '#f5f5f4';
      c.beginPath();
      c.moveTo(x + 9, y + 10);
      c.lineTo(x + 12, y + 6);
      c.lineTo(x + 15, y + 10);
      c.closePath();
      c.fill();
    }
  };

  const tracks = (c: CanvasRenderingContext2D) => {
    for (let row = 0; row < ROWS; row++)
      for (let col = 0; col < COLS; col++) {
        if (!g.track[idx(col, row)]) continue;
        const x = col * CS + CS / 2;
        const y = TOP + row * CS + CS / 2;
        const dirs: [number, number][] = [];
        for (const [dc, dr] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ] as const)
          if (inside(col + dc, row + dr) && (g.track[idx(col + dc, row + dr)] || indAt(g, col + dc, row + dr))) dirs.push([dc, dr]);
        const conn = dirs.filter(([dc, dr]) => g.track[idx(col + dc, row + dr)]);
        const use = conn.length ? conn : dirs.length ? dirs.slice(0, 1) : ([[1, 0]] as [number, number][]);
        if (g.terrain[idx(col, row)] === 'water') {
          c.fillStyle = '#92400e';
          c.fillRect(col * CS + 2, TOP + row * CS + 2, CS - 4, CS - 4);
        }
        // Sleepers then rails, from the centre to each connected edge.
        for (const [dc, dr] of use) {
          c.fillStyle = '#78350f';
          for (let k = 0; k < 3; k++) {
            const sx = x + dc * (k * 5 + 2);
            const sy = y + dr * (k * 5 + 2);
            if (dc) c.fillRect(sx - 1.5, sy - 7, 3, 14);
            else c.fillRect(sx - 7, sy - 1.5, 14, 3);
          }
        }
        c.strokeStyle = '#475569';
        c.lineWidth = 2;
        for (const [dc, dr] of use)
          for (const off of [-4, 4]) {
            c.beginPath();
            c.moveTo(x + (dr ? off : 0), y + (dc ? off : 0));
            c.lineTo(x + dc * (CS / 2) + (dr ? off : 0), y + dr * (CS / 2) + (dc ? off : 0));
            c.stroke();
          }
        if (use.length === 1 || (use.length === 2 && use[0]![0] !== -use[1]![0] && use[0]![1] !== -use[1]![1])) {
          c.fillStyle = '#475569';
          c.fillRect(x - 4.5, y - 4.5, 9, 9);
          c.fillStyle = '#78350f';
          c.fillRect(x - 3, y - 3, 6, 6);
        }
      }
  };

  const industry = (c: CanvasRenderingContext2D, ind: Ind) => {
    const x = ind.c * CS;
    const y = TOP + ind.r * CS;
    const cx = x + CS / 2;
    c.fillStyle = 'rgba(0,0,0,0.15)';
    c.fillRect(x + 2, y + CS - 6, CS - 4, 4);
    switch (ind.k) {
      case 'farm':
        c.fillStyle = '#facc15';
        c.fillRect(x + 2, y + 18, CS - 4, 9);
        c.strokeStyle = '#ca8a04';
        c.lineWidth = 1;
        for (let k = 0; k < 4; k++) {
          c.beginPath();
          c.moveTo(x + 4 + k * 7, y + 19);
          c.lineTo(x + 4 + k * 7, y + 26);
          c.stroke();
        }
        c.fillStyle = '#b91c1c';
        c.fillRect(x + 6, y + 6, 14, 12);
        c.fillStyle = '#7f1d1d';
        c.beginPath();
        c.moveTo(x + 4, y + 7);
        c.lineTo(x + 13, y + 1);
        c.lineTo(x + 22, y + 7);
        c.fill();
        c.fillStyle = '#fef3c7';
        c.fillRect(x + 11, y + 11, 4, 7);
        break;
      case 'camp':
        c.fillStyle = '#92400e';
        c.fillRect(x + 4, y + 10, 16, 12);
        c.fillStyle = '#451a03';
        c.beginPath();
        c.moveTo(x + 2, y + 11);
        c.lineTo(x + 12, y + 3);
        c.lineTo(x + 22, y + 11);
        c.fill();
        c.fillStyle = '#d97706';
        for (let k = 0; k < 3; k++) {
          c.beginPath();
          c.arc(x + 24, y + 24 - k * 4, 2.2, 0, Math.PI * 2);
          c.fill();
        }
        break;
      case 'mine':
        c.fillStyle = '#57534e';
        c.beginPath();
        c.moveTo(x + 1, y + CS - 3);
        c.lineTo(x + 15, y + 3);
        c.lineTo(x + CS - 1, y + CS - 3);
        c.fill();
        c.fillStyle = '#0c0a09';
        c.beginPath();
        c.arc(cx, y + 22, 6, Math.PI, 0);
        c.fill();
        c.fillRect(cx - 6, y + 22, 12, 5);
        c.strokeStyle = '#a16207';
        c.lineWidth = 2;
        c.strokeRect(cx - 7, y + 15, 14, 12);
        break;
      case 'mill': {
        c.fillStyle = '#e7e5e4';
        c.beginPath();
        c.moveTo(cx - 7, y + CS - 3);
        c.lineTo(cx - 4, y + 9);
        c.lineTo(cx + 4, y + 9);
        c.lineTo(cx + 7, y + CS - 3);
        c.fill();
        c.fillStyle = '#7c2d12';
        c.beginPath();
        c.moveTo(cx - 5, y + 10);
        c.lineTo(cx, y + 4);
        c.lineTo(cx + 5, y + 10);
        c.fill();
        const a = rm() ? 0.4 : time * 1.6;
        c.strokeStyle = '#78350f';
        c.lineWidth = 2.5;
        for (let k = 0; k < 4; k++) {
          const b = a + (k * Math.PI) / 2;
          c.beginPath();
          c.moveTo(cx, y + 9);
          c.lineTo(cx + Math.cos(b) * 12, y + 9 + Math.sin(b) * 12);
          c.stroke();
        }
        break;
      }
      case 'sawmill':
        c.fillStyle = '#b45309';
        c.fillRect(x + 3, y + 11, CS - 6, 15);
        c.fillStyle = '#78350f';
        c.fillRect(x + 1, y + 8, CS - 2, 4);
        c.fillStyle = '#cbd5e1';
        c.save();
        c.translate(x + 20, y + 19);
        c.rotate(rm() ? 0 : time * 6);
        c.beginPath();
        for (let k = 0; k < 8; k++) {
          const b = (k / 8) * Math.PI * 2;
          c.lineTo(Math.cos(b) * 6, Math.sin(b) * 6);
          c.lineTo(Math.cos(b + 0.4) * 4, Math.sin(b + 0.4) * 4);
        }
        c.fill();
        c.restore();
        break;
      case 'smelter':
        c.fillStyle = '#44403c';
        c.fillRect(x + 3, y + 13, CS - 6, 14);
        c.fillStyle = '#292524';
        c.fillRect(x + 18, y + 2, 6, 12);
        c.fillStyle = '#f97316';
        c.fillRect(x + 7, y + 18, 8, 5);
        if (!rm() && Math.random() < 0.08) smoke.push({ x: x + 21, y: y + 2, life: 0, s: 3 });
        break;
      case 'town':
        for (const [hx, hy, col] of [
          [3, 12, '#fde68a'],
          [15, 6, '#fecaca'],
          [14, 17, '#bfdbfe'],
        ] as const) {
          c.fillStyle = col;
          c.fillRect(x + hx, y + hy, 11, 9);
          c.fillStyle = '#b91c1c';
          c.beginPath();
          c.moveTo(x + hx - 1, y + hy + 1);
          c.lineTo(x + hx + 5.5, y + hy - 5);
          c.lineTo(x + hx + 12, y + hy + 1);
          c.fill();
          c.fillStyle = '#1e3a8a';
          c.fillRect(x + hx + 4, y + hy + 4, 3, 3);
        }
        break;
    }
  };

  const stationDraw = (c: CanvasRenderingContext2D, st: Station) => {
    const x = st.c * CS;
    const y = TOP + st.r * CS;
    c.fillStyle = '#e2e8f0';
    roundRectPath(c, x + 3, y + 3, CS - 6, 10, 2);
    c.fill();
    c.fillStyle = '#1d4ed8';
    c.beginPath();
    c.moveTo(x + 1, y + 5);
    c.lineTo(x + CS / 2, y - 3);
    c.lineTo(x + CS - 1, y + 5);
    c.fill();
    // Waiting cargo as little crates.
    let k = 0;
    for (const [cg, n] of Object.entries(st.stock) as [Cargo, number][]) {
      for (let j = 0; j < Math.min(5, Math.ceil(n / 4)); j++, k++) {
        c.fillStyle = CARGO_COL[cg];
        c.fillRect(x + 2 + (k % 6) * 4.5, y + CS - 6 - Math.floor(k / 6) * 4, 3.5, 3.5);
      }
    }
    if (pickA === st) {
      c.strokeStyle = '#fde047';
      c.lineWidth = 2.5;
      c.strokeRect(x + 1, y + 1, CS - 2, CS - 2);
    }
  };

  const render = () => {
    const c = prepareContext(ctx.canvas, W, H);
    if (!c) return;
    for (let row = 0; row < ROWS; row++) for (let col = 0; col < COLS; col++) tile(c, col, row);
    // Catchment preview for the station tool.
    if (tool === 1 && (kb || dragging)) {
      c.fillStyle = 'rgba(253,224,71,0.18)';
      c.fillRect((cursor.c - 1) * CS, TOP + (cursor.r - 1) * CS, CS * 3, CS * 3);
    }
    tracks(c);
    for (const ind of g.inds) industry(c, ind);
    for (const st of g.stations) stationDraw(c, st);
    // Trains: engine plus two wagons.
    for (const tr of g.trains) {
      const cars: [number, number][] = [trainXY(tr, 0), trainXY(tr, 0.42), trainXY(tr, 0.84)];
      const cargo = Object.entries(tr.load).find(([, n]) => (n ?? 0) > 0)?.[0] as Cargo | undefined;
      for (let k = cars.length - 1; k >= 0; k--) {
        const [tc, tr2] = cars[k]!;
        const x = tc * CS + CS / 2;
        const y = TOP + tr2 * CS + CS / 2;
        c.fillStyle = k === 0 ? '#dc2626' : '#334155';
        roundRectPath(c, x - 6, y - 6, 12, 12, 3);
        c.fill();
        if (k === 0) {
          c.fillStyle = '#111827';
          c.beginPath();
          c.arc(x, y, 2.5, 0, Math.PI * 2);
          c.fill();
          if (!rm() && tr.wait <= 0 && Math.random() < 0.15) smoke.push({ x, y: y - 6, life: 0, s: 2.5 });
        } else if (cargo) {
          c.fillStyle = CARGO_COL[cargo];
          c.fillRect(x - 4, y - 4, 8, 8);
        }
      }
    }
    for (const p of smoke) {
      c.fillStyle = `rgba(226,232,240,${0.6 * (1 - p.life)})`;
      c.beginPath();
      c.arc(p.x, p.y, p.s * (1 + p.life * 2), 0, Math.PI * 2);
      c.fill();
    }
    for (const f of floats) {
      c.globalAlpha = Math.max(0, 1 - f.life);
      c.font = '900 12px system-ui, sans-serif';
      c.lineWidth = 3;
      c.strokeStyle = 'rgba(0,0,0,0.55)';
      c.textAlign = 'center';
      c.strokeText(f.text, f.x, f.y - f.life * 24);
      text(c, f.text, f.x, f.y - f.life * 24, '900 12px system-ui, sans-serif', f.col, 'center');
    }
    c.globalAlpha = 1;
    if (kb) {
      c.strokeStyle = '#fff';
      c.lineWidth = 2;
      c.strokeRect(cursor.c * CS + 1, TOP + cursor.r * CS + 1, CS - 2, CS - 2);
    }
    // HUD.
    c.fillStyle = '#0f172a';
    c.fillRect(0, 0, W, TOP);
    const m = months(g);
    text(c, `$${g.money}`, 10, 16, '900 16px system-ui, sans-serif', g.money < 0 ? '#f87171' : '#fde047', 'left');
    text(c, `${S.months[m % 12]} · ${S.year(1 + Math.floor(m / 12))}`, W - 10, 16, '800 12px system-ui, sans-serif', '#e2e8f0', 'right');
    text(c, S.maps[g.map]!, W / 2, 16, '800 12px system-ui, sans-serif', '#93c5fd', 'center', 120);
    c.fillStyle = '#1e293b';
    roundRectPath(c, 10, 30, W - 20, 16, 8);
    c.fill();
    c.fillStyle = '#22c55e';
    roundRectPath(c, 10, 30, Math.max(16, (W - 20) * Math.min(1, g.delivered / goal(g))), 16, 8);
    c.fill();
    // Time left marker.
    const tl = Math.min(1, m / deadline(g));
    c.fillStyle = '#f87171';
    c.fillRect(10 + (W - 20) * tl - 1, 28, 2, 20);
    text(c, `${S.goal(g.delivered, goal(g))} · ${S.deadline(YEARS[g.map]!)}`, W / 2, 38.5, '800 10px system-ui, sans-serif', '#f8fafc', 'center', W - 30);
    // Toolbar.
    c.fillStyle = '#0f172a';
    c.fillRect(0, BAR, W, H - BAR);
    S.tools.forEach((name, i) => {
      const x = 6 + i * 70;
      c.fillStyle = tool === i && i < 4 ? '#2563eb' : '#1e293b';
      roundRectPath(c, x, BAR + 8, 66, 52, 10);
      c.fill();
      toolIcon(c, i, x + 33, BAR + 26);
      text(c, i === 4 ? S.speed(SPEEDS[speedI]!) : name, x + 33, BAR + 48, '800 11px system-ui, sans-serif', '#f8fafc', 'center', 62);
    });
    const tip = toast ? toast.text : info ? `${S.inds[info.k]}: ${MAKES[info.k] ? S.makes(S.cargo[MAKES[info.k]!]!) : ''}${MAKES[info.k] && ACCEPTS[info.k].length ? ' · ' : ''}${ACCEPTS[info.k].length ? S.wants(ACCEPTS[info.k].map((k) => S.cargo[k]).join(', ')) : ''}` : pickA ? S.pickB : m < 2 && !g.trains.length ? S.intro(goal(g), YEARS[g.map]!) : S.tip[tool]!;
    text(c, tip, W / 2, BAR + 82, '700 11px system-ui, sans-serif', toast ? toast.col : '#cbd5e1', 'center', W - 16);
    // Result overlay.
    btn = null;
    if (g.phase !== 'play') {
      c.fillStyle = 'rgba(2,6,23,0.8)';
      c.fillRect(0, 0, W, H);
      const won = g.phase === 'won';
      text(c, won ? S.won : g.money < -500 ? S.broke : S.lost, W / 2, 260, '900 24px system-ui, sans-serif', won ? '#86efac' : '#fca5a5', 'center', W - 24);
      text(c, S.total(total + score(g)), W / 2, 298, '800 15px system-ui, sans-serif', '#fde047', 'center');
      const last = !won || g.map >= MAPS - 1;
      btn = { x: 70, y: 340, w: W - 140, h: 54, on: () => (last ? finish() : nextMap()) };
      c.fillStyle = '#2563eb';
      roundRectPath(c, btn.x, btn.y, btn.w, btn.h, 14);
      c.fill();
      c.strokeStyle = kb ? '#fff' : '#93c5fd';
      c.lineWidth = kb ? 3 : 1.5;
      c.stroke();
      text(c, last ? S.finish : S.next, W / 2, btn.y + btn.h / 2, '900 17px system-ui, sans-serif', '#fff', 'center');
    }
  };

  const toolIcon = (c: CanvasRenderingContext2D, i: number, x: number, y: number) => {
    c.strokeStyle = '#e2e8f0';
    c.fillStyle = '#e2e8f0';
    c.lineWidth = 2;
    if (i === 0) {
      for (const o of [-4, 4]) {
        c.beginPath();
        c.moveTo(x - 12, y + o);
        c.lineTo(x + 12, y + o);
        c.stroke();
      }
      for (let k = -9; k <= 9; k += 6) c.fillRect(x + k - 1, y - 7, 2, 14);
    } else if (i === 1) {
      c.fillRect(x - 10, y - 1, 20, 7);
      c.beginPath();
      c.moveTo(x - 12, y);
      c.lineTo(x, y - 9);
      c.lineTo(x + 12, y);
      c.fill();
    } else if (i === 2) {
      roundRectPath(c, x - 12, y - 6, 14, 12, 3);
      c.fill();
      roundRectPath(c, x + 4, y - 5, 9, 10, 2);
      c.fill();
    } else if (i === 3) {
      c.beginPath();
      c.moveTo(x - 8, y - 8);
      c.lineTo(x + 8, y + 8);
      c.moveTo(x + 8, y - 8);
      c.lineTo(x - 8, y + 8);
      c.stroke();
    } else {
      c.beginPath();
      c.arc(x, y, 9, 0, Math.PI * 2);
      c.stroke();
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + Math.cos(time * SPEEDS[speedI]!) * 7, y + Math.sin(time * SPEEDS[speedI]!) * 7);
      c.stroke();
    }
  };

  // ---- actions --------------------------------------------------------------

  const failSound = () => beep(snd(), 160, 90, 'square', 0.03);

  const apply = (col: number, row: number, tap: boolean) => {
    if (g.phase !== 'play' || !inside(col, row)) return;
    info = null;
    if (tool === 0) {
      if (layTrack(g, col, row)) beep(snd(), 520 + Math.random() * 60, 25, 'square', 0.02);
      else if (tap) {
        const ind = indAt(g, col, row);
        if (ind) info = ind;
        else if (!g.track[idx(col, row)]) {
          failSound();
          if (g.terrain[idx(col, row)] !== 'hill') say(S.noMoney, '#fca5a5');
        }
      }
    } else if (tool === 1) {
      if (buildStation(g, col, row)) {
        beep(snd(), 700, 120, 'triangle', 0.05);
        save();
      } else {
        const ind = indAt(g, col, row);
        if (ind) info = ind;
        else {
          failSound();
          if (g.track[idx(col, row)] && g.money < COST.station) say(S.noMoney, '#fca5a5');
        }
      }
    } else if (tool === 2) {
      const st = stationAt(g, col, row);
      if (!st) {
        const ind = indAt(g, col, row);
        if (ind) info = ind;
        pickA = null;
        return;
      }
      if (!pickA) {
        pickA = st;
        beep(snd(), 800, 50, 'triangle', 0.03);
      } else if (pickA !== st) {
        if (g.money < COST.train) say(S.noMoney, '#fca5a5');
        else if (buyTrain(g, pickA, st)) {
          beep(snd(), 330, 150, 'square', 0.04);
          beep(snd(), 440, 200, 'square', 0.04);
          haptic(ctx.settings.vibration, 20);
          save();
        } else say(S.noRoute, '#fca5a5');
        pickA = null;
      }
    } else if (tool === 3) {
      const tr = g.trains.find((t) => {
        const [tc, trr] = trainXY(t);
        return Math.abs(tc - col) < 0.6 && Math.abs(trr - row) < 0.6;
      });
      if (tr) {
        sellTrain(g, tr);
        beep(snd(), 300, 120, 'sawtooth', 0.04);
      } else if (bulldoze(g, col, row)) beep(snd(), 200, 80, 'sawtooth', 0.04);
      else {
        const ind = indAt(g, col, row);
        if (ind) info = ind;
      }
      save();
    }
  };

  const nextMap = () => {
    total += score(g);
    g = createRail(Date.now() | 0, diff(), g.map + 1);
    pickA = null;
    info = null;
    toast = null;
    speedI = 1;
    save();
    ctx.onStage?.(g.map + 1, { g, total } satisfies Save);
  };

  const finish = () => {
    if (ended) return;
    const final = total + score(g);
    ended = true;
    writeJSON(key(), null);
    if (g.phase === 'won' && g.map >= MAPS - 1) ctx.onStage?.(1);
    ctx.onShareText?.(S.share(g.map + 1, final, g.phase === 'won' && g.map >= MAPS - 1));
    loop.stop();
    render();
    ctx.onGameOver(final);
  };

  const update = (dt: number) => {
    time += dt;
    const sp = SPEEDS[speedI]!;
    for (let k = 0; k < sp; k++) handle(step(g, Math.min(dt, 1 / 30)));
    for (const f of floats) f.life += dt * 0.8;
    floats = floats.filter((f) => f.life < 1);
    for (const p of smoke) {
      p.life += dt * 0.8;
      p.y -= 12 * dt;
      p.x += 4 * dt;
    }
    smoke = smoke.filter((p) => p.life < 1);
    if (smoke.length > 80) smoke.splice(0, smoke.length - 80);
    if (toast) {
      toast.life += dt;
      if (toast.life > 2.5) toast = null;
    }
    saveT += dt;
    if (saveT > 10) {
      saveT = 0;
      save();
    }
    status();
  };

  const loop = createLoop(update, render, 1 / 60);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    const k = key();
    const saved = restored.has(k) ? null : readJSON<Save | null>(k, null);
    restored.add(k);
    if (saved && saved.g && Array.isArray(saved.g.track) && saved.g.track.length === COLS * ROWS) {
      g = saved.g;
      total = saved.total ?? 0;
      ctx.onContinue?.(g.map + 1);
    } else {
      const snap = ctx.stage?.().data as Save | null | undefined;
      const ok = snap?.g && Array.isArray(snap.g.track) && snap.g.track.length === COLS * ROWS;
      g = ok ? snap.g : createRail(Date.now() | 0, diff(), 0);
      total = ok ? (snap.total ?? 0) : 0;
      writeJSON(k, null);
    }
    tool = 0;
    speedI = 1;
    pickA = null;
    info = null;
    floats = [];
    smoke = [];
    toast = null;
    ended = false;
    lastStatus = '';
    status();
    render();
  };
  reset();
  if (import.meta.env.DEV) Object.assign(window, { __iron: () => g });

  const cellAt = (x: number, y: number) => ({ c: Math.floor(x / CS), r: Math.floor((y - TOP) / CS) });

  return {
    start: () => loop.start(),
    pause: () => {
      loop.stop();
      dragging = false;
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
          if (btn) {
            if (a.x >= btn.x && a.x <= btn.x + btn.w && a.y >= btn.y && a.y <= btn.y + btn.h) btn.on();
            return;
          }
          if (a.y >= BAR + 8 && a.y <= BAR + 60) {
            const i = Math.floor((a.x - 6) / 70);
            if (i >= 0 && i < 4) {
              tool = i;
              pickA = null;
              info = null;
              beep(snd(), 600, 30, 'triangle', 0.02);
            } else if (i === 4) speedI = (speedI + 1) % SPEEDS.length;
            return;
          }
          if (a.y < TOP || a.y >= BAR) return;
          const cell = cellAt(a.x, a.y);
          cursor = cell;
          dragging = true;
          lastCell = cell;
          apply(cell.c, cell.r, true);
        } else if (a.phase === 'move' && dragging && tool === 0) {
          const cell = cellAt(a.x, a.y);
          if (!lastCell || (cell.c === lastCell.c && cell.r === lastCell.r)) return;
          // Fill every cell between the last and this one (fast drags skip cells).
          let { c: cc, r: rr } = lastCell;
          while (cc !== cell.c || rr !== cell.r) {
            if (Math.abs(cell.c - cc) >= Math.abs(cell.r - rr)) cc += Math.sign(cell.c - cc);
            else rr += Math.sign(cell.r - rr);
            apply(cc, rr, false);
          }
          lastCell = cell;
          cursor = cell;
        } else if (a.phase === 'up') {
          if (dragging && tool === 0) save();
          dragging = false;
          lastCell = null;
        }
        return;
      }
      kb = true;
      if (g.phase !== 'play') {
        if (a.type === 'primary') btn?.on();
        return;
      }
      if (a.type === 'direction' && a.pressed) {
        const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[a.dir]!;
        cursor = { c: Math.max(0, Math.min(COLS - 1, cursor.c + d[0]!)), r: Math.max(0, Math.min(ROWS - 1, cursor.r + d[1]!)) };
        if (tool === 0 && dragging) apply(cursor.c, cursor.r, false);
      } else if (a.type === 'primary') {
        apply(cursor.c, cursor.r, true);
        if (tool === 0) dragging = !dragging;
      } else if (a.type === 'key') {
        tool = (tool + (a.key === 'e' ? 1 : 3)) % 4;
        pickA = null;
        dragging = false;
      } else if (a.type === 'digit' && a.value >= 1 && a.value <= 5) {
        if (a.value === 5) speedI = (speedI + 1) % SPEEDS.length;
        else {
          tool = a.value - 1;
          pickA = null;
          dragging = false;
        }
      }
    },
    dispose: () => {
      loop.stop();
      save();
    },
  };
}
