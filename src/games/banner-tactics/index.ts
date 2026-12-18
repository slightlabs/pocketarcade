import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { toDifficulty } from '../shared/difficulty';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { STRINGS } from './strings';
import {
  act,
  BANNERS,
  COLS,
  createCampaign,
  endTurn,
  enemyStep,
  finishBattle,
  FOREST,
  forecast,
  HILL,
  KINDS,
  move,
  pathTo,
  reach,
  ROCK,
  ROWS,
  score,
  STAGES,
  startBattle,
  takeBoon,
  targets,
  unitAt,
  wait,
  WATER,
  type Campaign,
  type Ev,
  type Unit,
} from './logic';

export const W = 360;
export const H = 640;
const T = 40;
const TOP = 58;
const PANEL = TOP + ROWS * T;
interface Btn { x: number; y: number; w: number; h: number; act: () => void; on: boolean }
type Anim =
  | { k: 'move'; id: number; path: [number, number][]; t: number; then: () => void }
  | { k: 'strike'; from: number; to: number; t: number; evs: Ev[]; then: () => void }
  | { k: 'pause'; t: number; then: () => void };

const hash = (a: number, b: number) => {
  let h = Math.imul(a + 7, 374761393) ^ Math.imul(b + 3, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const LOOK: Record<string, { body: string; trim: string; size: number }> = {
  knight: { body: '#94a3b8', trim: '#e2e8f0', size: 1 },
  archer: { body: '#15803d', trim: '#bbf7d0', size: 0.9 },
  mage: { body: '#6d28d9', trim: '#c4b5fd', size: 0.9 },
  cleric: { body: '#f8fafc', trim: '#fde68a', size: 0.92 },
  goblin: { body: '#65a30d', trim: '#d9f99d', size: 0.8 },
  wolf: { body: '#57534e', trim: '#e7e5e4', size: 0.9 },
  bowman: { body: '#9f1239', trim: '#fecdd3', size: 0.88 },
  orc: { body: '#4d5b23', trim: '#bef264', size: 1.12 },
  shaman: { body: '#7e22ce', trim: '#f0abfc', size: 0.9 },
  warlord: { body: '#7f1d1d', trim: '#fbbf24', size: 1.3 },
  wyrm: { body: '#b91c1c', trim: '#fb923c', size: 1.55 },
};

export default function createBannerTactics(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const key = () => `banner-tactics:save:${toDifficulty(ctx.variant())}`;
  const restored = new Set<string>();
  let c: Campaign = createCampaign(Date.now(), toDifficulty(ctx.variant()));
  let sel: Unit | null = null;
  let from: [number, number] | null = null;
  let aim: Unit | null = null;
  let peek: Unit | null = null;
  let anim: Anim | null = null;
  let cur = { x: 4, y: 10 };
  let keyboard = false;
  let btns: Btn[] = [];
  let focus = 0;
  let time = 0;
  let toast = { text: '', t: 0 };
  let pops: { x: number; y: number; text: string; col: string; t: number }[] = [];
  let parts: { x: number; y: number; vx: number; vy: number; life: number; col: string }[] = [];
  let ghosts: { u: Unit; t: number }[] = [];
  let shown = new Map<number, { x: number; y: number }>();
  let endT = -1;
  let ended = false;
  let lastStatus = '';
  let boardFor: number[] | null = null;
  const board = document.createElement('canvas');
  board.width = W * 2;
  board.height = ROWS * T * 2;
  const rm = () => ctx.settings.reducedMotion;
  const snd = () => ctx.settings.sound;

  const say = (text: string, t = 2) => (toast = { text, t });
  const save = () => writeJSON(key(), c.phase === 'over' || c.phase === 'won' ? null : c);
  const status = () => {
    ctx.onScore(score(c));
    const st = S.status(Math.min(STAGES, c.stage + 1), c.battle?.turn ?? 0);
    if (st !== lastStatus) {
      lastStatus = st;
      ctx.onStatus?.(st);
    }
  };
  const px = (x: number) => x * T + T / 2;
  const py = (y: number) => TOP + y * T + T / 2;
  const posOf = (u: Unit) => shown.get(u.id) ?? { x: px(u.x), y: py(u.y) };
  const byId = (id: number) => c.battle?.units.find((u) => u.id === id);

  // ---------- the painted board ----------

  const paintBoard = (map: number[]) => {
    const g = board.getContext('2d');
    if (!g) return;
    g.setTransform(2, 0, 0, 2, 0, 0);
    for (let y = 0; y < ROWS; y++)
      for (let x = 0; x < COLS; x++) {
        const t = map[y * COLS + x]!;
        const X = x * T;
        const Y = y * T;
        const v = hash(x, y);
        g.fillStyle = t === WATER ? '#1e5a8a' : `hsl(${95 + v * 14}, ${38 + v * 8}%, ${33 + v * 6}%)`;
        g.fillRect(X, Y, T, T);
        if (t !== WATER) {
          for (let k = 0; k < 7; k++) {
            g.fillStyle = hash(k, x * 31 + y) > 0.5 ? 'rgba(190,230,120,0.25)' : 'rgba(20,50,20,0.25)';
            g.fillRect(X + hash(x + k, y) * T, Y + hash(x, y + k) * T, 1.5, 3);
          }
        }
        if (t === WATER) {
          const nb = (dx: number, dy: number) => map[(y + dy) * COLS + x + dx] !== WATER && x + dx >= 0 && x + dx < COLS && y + dy >= 0 && y + dy < ROWS;
          g.fillStyle = '#d6c08a';
          if (nb(0, -1)) g.fillRect(X, Y, T, 3);
          if (nb(0, 1)) g.fillRect(X, Y + T - 3, T, 3);
          if (nb(-1, 0)) g.fillRect(X, Y, 3, T);
          if (nb(1, 0)) g.fillRect(X + T - 3, Y, 3, T);
        } else if (t === HILL) {
          const hg = g.createRadialGradient(X + 15, Y + 15, 2, X + 20, Y + 22, 22);
          hg.addColorStop(0, '#a3b56a');
          hg.addColorStop(1, '#5b6b30');
          g.fillStyle = hg;
          g.beginPath();
          g.ellipse(X + 20, Y + 24, 18, 13, 0, Math.PI, 0);
          g.lineTo(X + 38, Y + 30);
          g.lineTo(X + 2, Y + 30);
          g.fill();
          g.strokeStyle = 'rgba(40,50,20,0.35)';
          g.lineWidth = 1;
          g.beginPath();
          g.arc(X + 20, Y + 28, 9, Math.PI * 1.1, Math.PI * 1.9);
          g.stroke();
        } else if (t === ROCK) {
          for (const [ox, oy, r] of [[14, 22, 10], [26, 26, 9], [22, 14, 7]] as const) {
            g.fillStyle = 'rgba(0,0,0,0.3)';
            g.beginPath();
            g.ellipse(X + ox + 2, Y + oy + 4, r, r * 0.6, 0, 0, Math.PI * 2);
            g.fill();
            const rg = g.createRadialGradient(X + ox - 3, Y + oy - 3, 1, X + ox, Y + oy, r);
            rg.addColorStop(0, '#d6d3d1');
            rg.addColorStop(1, '#57534e');
            g.fillStyle = rg;
            g.beginPath();
            g.arc(X + ox, Y + oy, r, 0, Math.PI * 2);
            g.fill();
          }
        } else if (t === FOREST) {
          for (const [ox, oy, r] of [[12, 16, 9], [28, 14, 8], [20, 28, 10]] as const) {
            g.fillStyle = 'rgba(0,0,0,0.3)';
            g.beginPath();
            g.ellipse(X + ox + 3, Y + oy + 6, r, r * 0.6, 0, 0, Math.PI * 2);
            g.fill();
            g.fillStyle = '#5b3a1a';
            g.fillRect(X + ox - 1.5, Y + oy + 2, 3, 6);
            for (let j = 0; j < 3; j++) {
              g.fillStyle = ['#14532d', '#166534', '#22803d'][j]!;
              g.beginPath();
              g.arc(X + ox - j, Y + oy - j * 2, r * (1 - j * 0.25), 0, Math.PI * 2);
              g.fill();
            }
          }
        }
      }
    g.strokeStyle = 'rgba(0,0,0,0.12)';
    g.lineWidth = 1;
    for (let x = 1; x < COLS; x++) {
      g.beginPath();
      g.moveTo(x * T, 0);
      g.lineTo(x * T, ROWS * T);
      g.stroke();
    }
    for (let y = 1; y < ROWS; y++) {
      g.beginPath();
      g.moveTo(0, y * T);
      g.lineTo(W, y * T);
      g.stroke();
    }
    boardFor = map;
  };

  // ---------- flow ----------

  const handleEvs = (evs: Ev[]) => {
    for (const e of evs) {
      const u = byId(e.t === 'die' || e.t === 'level' ? e.id : e.t === 'counter' ? e.to : e.to);
      if (!u) continue;
      const p = posOf(u);
      if (e.t === 'hit') {
        pops.push({ x: p.x, y: p.y - 14, text: `-${e.dmg}`, col: u.side === 0 ? '#fca5a5' : '#fde68a', t: 0 });
        for (let k = 0; k < (rm() ? 2 : 10); k++) parts.push({ x: p.x, y: p.y, vx: (Math.random() - 0.5) * 140, vy: -Math.random() * 120, life: 0, col: e.aoe ? '#fb923c' : '#fef3c7' });
        beep(snd(), u.side === 0 ? 160 : 300, 70, 'square', 0.03);
        if (u.side === 0) haptic(ctx.settings.vibration, 20);
      } else if (e.t === 'heal') {
        pops.push({ x: p.x, y: p.y - 14, text: `+${e.amt}`, col: '#86efac', t: 0 });
        for (let k = 0; k < (rm() ? 2 : 12); k++) parts.push({ x: p.x + (Math.random() - 0.5) * 20, y: p.y + 10, vx: 0, vy: -40 - Math.random() * 40, life: 0, col: '#bbf7d0' });
        beep(snd(), 880, 160, 'sine', 0.03);
      } else if (e.t === 'die') {
        ghosts.push({ u: { ...u }, t: 0 });
        beep(snd(), u.side === 0 ? 110 : 220, 260, 'sawtooth', 0.03);
      } else if (e.t === 'level') {
        pops.push({ x: p.x, y: p.y - 30, text: S.levelUp, col: '#fde047', t: -0.3 });
        beep(snd(), 1046, 220, 'triangle');
      }
    }
  };

  const afterBattleCheck = () => {
    const b = c.battle;
    if (!b || (b.phase !== 'won' && b.phase !== 'lost')) return false;
    const won = b.phase === 'won';
    anim = {
      k: 'pause',
      t: -1.2,
      then: () => {
        finishBattle(c);
        sel = null;
        aim = null;
        focus = 0;
        if (c.phase === 'over' || c.phase === 'won') {
          endT = 0;
          say(c.phase === 'won' ? S.champion : S.over, 4);
          ctx.onShareText?.(S.share(c.phase === 'won', c.stage + 1, score(c)));
          beep(snd(), c.phase === 'won' ? 1318 : 90, 900, 'triangle');
        } else say(won ? S.won : S.lost, 2.5);
        if (won) ctx.onStage?.(c.phase === 'won' ? 1 : c.stage + 1, c.phase === 'won' ? null : c);
        save();
        status();
      },
    };
    say(won ? S.won : S.lost, 2);
    beep(snd(), won ? 784 : 130, 400, 'triangle');
    beep(snd(), won ? 1046 : 98, 600, 'triangle');
    return true;
  };

  const runEnemies = () => {
    const b = c.battle;
    if (!b || b.phase !== 'enemy') return;
    const step = enemyStep(c, b);
    if (!step) {
      say(S.yours, 1.4);
      save();
      status();
      return;
    }
    const strike = () => {
      if (step.ev.length) {
        const tgt = step.ev.find((e) => e.t === 'hit' || e.t === 'heal');
        anim = {
          k: 'strike',
          from: step.u.id,
          to: tgt && (tgt.t === 'hit' || tgt.t === 'heal') ? tgt.to : step.u.id,
          t: 0,
          evs: step.ev,
          then: () => {
            if (!afterBattleCheck()) runEnemies();
          },
        };
      } else anim = { k: 'pause', t: 0.15, then: runEnemies };
    };
    if (step.path.length) anim = { k: 'move', id: step.u.id, path: [step.from, ...step.path], t: 0, then: strike };
    else strike();
  };

  const doEndTurn = () => {
    const b = c.battle;
    if (!b || b.phase !== 'player' || anim) return;
    sel = null;
    aim = null;
    endTurn(b);
    say(S.theirs, 1.2);
    beep(snd(), 196, 300, 'sawtooth', 0.03);
    anim = { k: 'pause', t: 0.6, then: runEnemies };
  };

  const finishUnit = () => {
    sel = null;
    aim = null;
    from = null;
    const b = c.battle;
    if (!b) return;
    if (!afterBattleCheck()) {
      save();
      if (!b.units.some((u) => u.side === 0 && u.hp > 0 && !u.acted)) doEndTurn();
    }
  };

  const strikeAt = (u: Unit, t: Unit) => {
    const b = c.battle!;
    const evs = act(c, b, u, t);
    if (!evs.length) return;
    anim = { k: 'strike', from: u.id, to: t.id, t: 0, evs, then: finishUnit };
  };

  const tapTile = (x: number, y: number) => {
    const b = c.battle;
    if (!b || b.phase !== 'player' || anim) return;
    const o = unitAt(b, x, y);
    if (sel && !sel.acted) {
      const tg = targets(b, sel);
      if (o && tg.includes(o)) {
        if (aim === o) strikeAt(sel, o);
        else {
          aim = o;
          beep(snd(), 520, 40, 'triangle', 0.02);
        }
        return;
      }
      if (!sel.moved && reach(b, sel).has(y * COLS + x) && !(o && o !== sel)) {
        const u = sel;
        const path = pathTo(b, u, x, y);
        from = [u.x, u.y];
        const start: [number, number] = [u.x, u.y];
        move(b, u, x, y);
        aim = null;
        beep(snd(), 330, 60, 'triangle', 0.02);
        if (!path.length) {
          afterMove(u);
          return;
        }
        anim = { k: 'move', id: u.id, path: [start, ...path], t: 0, then: () => afterMove(u) };
        return;
      }
    }
    aim = null;
    if (o && o.side === 0 && !o.acted) {
      sel = o;
      peek = null;
      from = null;
      beep(snd(), 600, 40, 'triangle', 0.02);
    } else if (o) {
      peek = o;
      sel = null;
    } else {
      sel = null;
      peek = null;
    }
  };
  const afterMove = (u: Unit) => {
    const b = c.battle!;
    if (!targets(b, u).length) {
      wait(u);
      finishUnit();
    }
  };
  const cancel = () => {
    const b = c.battle;
    if (!b || anim) return;
    if (sel && from && sel.moved && !sel.acted) {
      sel.x = from[0];
      sel.y = from[1];
      sel.moved = false;
      shown.delete(sel.id);
      from = null;
      aim = null;
    } else {
      sel = null;
      aim = null;
      peek = null;
    }
  };

  // ---------- update ----------

  const update = (dt: number) => {
    time += dt;
    toast.t = Math.max(0, toast.t - dt);
    for (const p of pops) p.t += dt;
    pops = pops.filter((p) => p.t < 1.1);
    for (const p of parts) {
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 260 * dt;
    }
    parts = parts.filter((p) => p.life < 0.6);
    for (const gh of ghosts) gh.t += dt;
    ghosts = ghosts.filter((gh) => gh.t < 0.7);
    const sp = rm() ? 3 : 1;
    if (anim) {
      anim.t += dt * sp;
      if (anim.k === 'move') {
        const per = 0.11;
        const seg = Math.min(anim.path.length - 1, Math.floor(anim.t / per));
        const f = Math.min(1, anim.t / per - seg);
        const a = anim.path[seg]!;
        const z = anim.path[Math.min(anim.path.length - 1, seg + 1)]!;
        shown.set(anim.id, { x: px(a[0] + (z[0] - a[0]) * f), y: py(a[1] + (z[1] - a[1]) * f) });
        if (anim.t >= per * (anim.path.length - 1)) {
          shown.delete(anim.id);
          const then = anim.then;
          anim = null;
          then();
        }
      } else if (anim.k === 'strike') {
        if (anim.evs.length && anim.t >= 0.22) {
          handleEvs(anim.evs);
          anim.evs = [];
        }
        if (anim.t >= 0.5) {
          const then = anim.then;
          anim = null;
          then();
        }
      } else if (anim.t >= 0.5) {
        const then = anim.then;
        anim = null;
        then();
      }
    }
    status();
    if (endT >= 0) {
      endT += dt;
      if (endT > 2.5 && !ended) {
        ended = true;
        writeJSON(key(), null);
        loop.stop();
        render();
        ctx.onGameOver(score(c));
      }
    }
  };

  // ---------- drawing ----------

  const text = (g: CanvasRenderingContext2D, t: string, x: number, y: number, font: string, col: string, align: CanvasTextAlign = 'left', max?: number) => {
    g.font = font;
    g.fillStyle = col;
    g.textAlign = align;
    g.textBaseline = 'middle';
    g.fillText(t, x, y, max);
  };
  const btn = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, label: string, actFn: () => void, on = true, accent = '#60a5fa') => {
    const i = btns.length;
    btns.push({ x, y, w, h, act: actFn, on });
    g.globalAlpha = on ? 1 : 0.4;
    const gr = g.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, '#1e293b');
    gr.addColorStop(1, '#0f172a');
    g.fillStyle = gr;
    roundRectPath(g, x, y, w, h, 10);
    g.fill();
    g.strokeStyle = accent + 'bb';
    g.lineWidth = 1.5;
    g.stroke();
    if (keyboard && focus === i) {
      g.strokeStyle = '#fde047';
      g.lineWidth = 2.5;
      roundRectPath(g, x - 3, y - 3, w + 6, h + 6, 12);
      g.stroke();
    }
    text(g, label, x + w / 2, y + h / 2 + 1, '700 12.5px system-ui, sans-serif', '#f1f5f9', 'center', w - 8);
    g.globalAlpha = 1;
  };

  const drawUnit = (g: CanvasRenderingContext2D, u: Unit, x: number, y: number, alpha = 1) => {
    const L = LOOK[u.kind]!;
    const z = 13 * L.size;
    const dim = u.side === 0 && u.acted && c.battle?.phase === 'player';
    const bob = rm() ? 0 : Math.sin(time * 3 + u.id) * 1.2;
    g.globalAlpha = alpha * (dim ? 0.55 : 1);
    g.fillStyle = 'rgba(0,0,0,0.35)';
    g.beginPath();
    g.ellipse(x, y + 12, z * 0.9, z * 0.35, 0, 0, Math.PI * 2);
    g.fill();
    const yy = y + bob - 2;
    if (u.kind === 'wolf') {
      g.fillStyle = L.body;
      g.beginPath();
      g.ellipse(x, yy + 4, z, z * 0.55, 0, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.ellipse(x - z * 0.8, yy - 1, z * 0.45, z * 0.38, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = L.trim;
      g.fillRect(x - z * 1.05, yy - 3, 2, 2);
      g.beginPath();
      g.moveTo(x - z * 0.9, yy - 6);
      g.lineTo(x - z * 0.7, yy - 11);
      g.lineTo(x - z * 0.55, yy - 5);
      g.fill();
    } else if (u.kind === 'wyrm') {
      g.fillStyle = '#7f1d1d';
      const fl = rm() ? 0 : Math.sin(time * 5) * 4;
      for (const s of [-1, 1]) {
        g.beginPath();
        g.moveTo(x + s * 4, yy - 2);
        g.lineTo(x + s * (z + 8), yy - 12 - fl);
        g.lineTo(x + s * (z + 2), yy + 6);
        g.fill();
      }
      const wg = g.createRadialGradient(x - 3, yy - 3, 2, x, yy, z * 0.8);
      wg.addColorStop(0, L.trim);
      wg.addColorStop(1, L.body);
      g.fillStyle = wg;
      g.beginPath();
      g.ellipse(x, yy + 2, z * 0.6, z * 0.75, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#fde047';
      g.fillRect(x - 4, yy - 6, 2.5, 2.5);
      g.fillRect(x + 2, yy - 6, 2.5, 2.5);
    } else {
      // Body and head.
      const bg = g.createLinearGradient(x - z, 0, x + z, 0);
      bg.addColorStop(0, L.body);
      bg.addColorStop(1, shade(L.body));
      g.fillStyle = bg;
      g.beginPath();
      g.moveTo(x - z * 0.62, yy + 10);
      g.lineTo(x - z * 0.48, yy - 2);
      g.lineTo(x + z * 0.48, yy - 2);
      g.lineTo(x + z * 0.62, yy + 10);
      g.fill();
      const skin = u.side === 1 && u.kind !== 'bowman' && u.kind !== 'shaman' ? L.body : '#f1c9a5';
      g.fillStyle = skin;
      g.beginPath();
      g.arc(x, yy - 7, z * 0.4, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#0f172a';
      g.fillRect(x - 3, yy - 8, 1.8, 1.8);
      g.fillRect(x + 1.5, yy - 8, 1.8, 1.8);
      g.strokeStyle = L.trim;
      g.fillStyle = L.trim;
      g.lineWidth = 1.6;
      if (u.kind === 'knight' || u.kind === 'warlord') {
        g.fillStyle = u.kind === 'knight' ? '#cbd5e1' : '#44403c';
        g.beginPath();
        g.arc(x, yy - 8, z * 0.42, Math.PI, 0);
        g.fill();
        g.fillStyle = u.kind === 'knight' ? '#1d4ed8' : '#b91c1c';
        roundRectPath(g, x - z * 0.95, yy - 1, z * 0.6, z * 0.8, 3);
        g.fill();
        g.strokeStyle = '#e2e8f0';
        g.beginPath();
        g.moveTo(x + z * 0.6, yy + 6);
        g.lineTo(x + z * 0.95, yy - 10);
        g.stroke();
        if (u.kind === 'warlord') {
          g.fillStyle = '#fef3c7';
          for (const s of [-1, 1]) {
            g.beginPath();
            g.moveTo(x + s * 5, yy - 12);
            g.lineTo(x + s * 11, yy - 19);
            g.lineTo(x + s * 7, yy - 9);
            g.fill();
          }
        }
      } else if (u.kind === 'archer' || u.kind === 'bowman') {
        g.beginPath();
        g.arc(x + z * 0.55, yy + 1, z * 0.6, -1.2, 1.2);
        g.stroke();
        g.fillStyle = L.body;
        g.beginPath();
        g.arc(x, yy - 8, z * 0.44, Math.PI * 0.9, Math.PI * 2.1);
        g.fill();
      } else if (u.kind === 'mage' || u.kind === 'shaman') {
        g.fillStyle = L.body;
        g.beginPath();
        g.moveTo(x - z * 0.5, yy - 9);
        g.lineTo(x + z * 0.1, yy - 22);
        g.lineTo(x + z * 0.5, yy - 9);
        g.fill();
        g.strokeStyle = '#a16207';
        g.beginPath();
        g.moveTo(x + z * 0.75, yy + 10);
        g.lineTo(x + z * 0.75, yy - 10);
        g.stroke();
        const og = g.createRadialGradient(x + z * 0.75, yy - 12, 0, x + z * 0.75, yy - 12, 7);
        og.addColorStop(0, '#fff');
        og.addColorStop(0.4, L.trim);
        og.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = og;
        g.fillRect(x + z * 0.75 - 7, yy - 19, 14, 14);
      } else if (u.kind === 'cleric') {
        g.strokeStyle = '#fde68a';
        g.beginPath();
        g.ellipse(x, yy - 14, 6, 2, 0, 0, Math.PI * 2);
        g.stroke();
        g.fillStyle = '#ca8a04';
        g.fillRect(x - 1, yy, 2, 8);
        g.fillRect(x - 3.5, yy + 2, 7, 2);
      } else if (u.kind === 'orc' || u.kind === 'goblin') {
        g.fillStyle = '#fef3c7';
        g.fillRect(x - 3, yy - 4, 1.5, 2.5);
        g.fillRect(x + 1.5, yy - 4, 1.5, 2.5);
        g.strokeStyle = '#78716c';
        g.lineWidth = u.kind === 'orc' ? 3 : 2;
        g.beginPath();
        g.moveTo(x + z * 0.6, yy + 6);
        g.lineTo(x + z * 0.9, yy - 8);
        g.stroke();
      }
    }
    // A pennant marks the side.
    if (u.side === 0) {
      g.fillStyle = '#1e3a8a';
      g.fillRect(x - z * 0.85, yy - 20, 1.5, 16);
      g.fillStyle = '#3b82f6';
      g.beginPath();
      g.moveTo(x - z * 0.85 + 1.5, yy - 20);
      g.lineTo(x - z * 0.85 + 9, yy - 17);
      g.lineTo(x - z * 0.85 + 1.5, yy - 14);
      g.fill();
    }
    g.globalAlpha = alpha;
    const w = 26;
    g.fillStyle = 'rgba(0,0,0,0.6)';
    g.fillRect(x - w / 2, y + 15, w, 3.5);
    g.fillStyle = u.side === 0 ? '#4ade80' : '#f87171';
    g.fillRect(x - w / 2, y + 15, (w * u.hp) / u.maxHp, 3.5);
    g.globalAlpha = 1;
  };
  const shade = (c0: string) => {
    const n = parseInt(c0.slice(1), 16);
    const f = (v: number) => Math.round(v * 0.62);
    return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
  };

  const tileFill = (g: CanvasRenderingContext2D, x: number, y: number, col: string) => {
    g.fillStyle = col;
    g.fillRect(x * T + 1, TOP + y * T + 1, T - 2, T - 2);
  };

  const drawBattle = (g: CanvasRenderingContext2D) => {
    const b = c.battle!;
    if (boardFor !== b.map) paintBoard(b.map);
    g.drawImage(board, 0, TOP, W, ROWS * T);
    // Water shimmer.
    if (!rm()) {
      g.strokeStyle = 'rgba(191,219,254,0.35)';
      g.lineWidth = 1;
      for (let i = 0; i < b.map.length; i++) {
        if (b.map[i] !== WATER) continue;
        const x = (i % COLS) * T;
        const y = TOP + Math.floor(i / COLS) * T;
        for (let k = 0; k < 2; k++) {
          const yy = y + 12 + k * 14;
          const o = Math.sin(time * 1.5 + i + k) * 5;
          g.beginPath();
          g.moveTo(x + 8 + o, yy);
          g.quadraticCurveTo(x + 14 + o, yy - 3, x + 20 + o, yy);
          g.stroke();
        }
      }
    }
    // Overlays.
    const u = sel;
    if (u && b.phase === 'player' && !anim) {
      if (!u.moved) {
        for (const k of reach(b, u).keys()) tileFill(g, k % COLS, Math.floor(k / COLS), 'rgba(59,130,246,0.4)');
      }
      for (const t of targets(b, u)) tileFill(g, t.x, t.y, t.side === u.side ? 'rgba(74,222,128,0.4)' : 'rgba(239,68,68,0.45)');
      g.strokeStyle = '#fde047';
      g.lineWidth = 2;
      g.strokeRect(u.x * T + 2, TOP + u.y * T + 2, T - 4, T - 4);
    }
    if (peek && peek.hp > 0 && !anim) {
      for (const k of reach(b, peek).keys()) tileFill(g, k % COLS, Math.floor(k / COLS), 'rgba(249,115,22,0.22)');
    }
    if (aim) {
      const pulse = 0.6 + 0.4 * Math.sin(time * 8);
      g.strokeStyle = `rgba(253,224,71,${pulse})`;
      g.lineWidth = 3;
      g.strokeRect(aim.x * T + 2, TOP + aim.y * T + 2, T - 4, T - 4);
    }
    if (keyboard && b.phase === 'player') {
      g.strokeStyle = '#f8fafc';
      g.lineWidth = 2;
      g.setLineDash([5, 4]);
      g.strokeRect(cur.x * T + 3, TOP + cur.y * T + 3, T - 6, T - 6);
      g.setLineDash([]);
    }
    // Units, back to front.
    const list = b.units.filter((o) => o.hp > 0).sort((a, z) => posOf(a).y - posOf(z).y);
    for (const o of list) {
      let { x, y } = posOf(o);
      if (anim?.k === 'strike' && anim.from === o.id && anim.to !== o.id) {
        const t = byId(anim.to);
        if (t && Math.abs(t.x - o.x) + Math.abs(t.y - o.y) === 1) {
          const k = Math.sin(Math.min(1, anim.t / 0.4) * Math.PI) * 10;
          const p = posOf(t);
          const d = Math.hypot(p.x - x, p.y - y) || 1;
          x += ((p.x - x) / d) * k;
          y += ((p.y - y) / d) * k;
        }
      }
      if (anim?.k === 'strike' && anim.to === o.id && anim.t > 0.22 && anim.t < 0.4 && !rm()) x += Math.sin(anim.t * 90) * 2.5;
      drawUnit(g, o, x, y);
    }
    for (const gh of ghosts) drawUnit(g, gh.u, px(gh.u.x), py(gh.u.y) - gh.t * 12, 1 - gh.t / 0.7);
    // Projectiles.
    if (anim?.k === 'strike') {
      const a = byId(anim.from);
      const t = byId(anim.to) ?? ghosts.find((gh) => gh.u.id === (anim as { to: number }).to)?.u;
      if (a && t && a !== t && Math.abs(t.x - a.x) + Math.abs(t.y - a.y) > 1 && anim.t < 0.24) {
        const f = anim.t / 0.24;
        const p0 = posOf(a);
        const p1 = { x: px(t.x), y: py(t.y) };
        const x = p0.x + (p1.x - p0.x) * f;
        const y = p0.y + (p1.y - p0.y) * f - Math.sin(f * Math.PI) * 18;
        const magic = KINDS[a.kind].aoe || a.kind === 'shaman' || a.kind === 'wyrm' || a.kind === 'cleric';
        if (magic) {
          const og = g.createRadialGradient(x, y, 0, x, y, 10);
          og.addColorStop(0, '#fff');
          og.addColorStop(0.4, a.kind === 'cleric' || (a.kind === 'shaman' && t.side === a.side) ? '#86efac' : '#fb923c');
          og.addColorStop(1, 'rgba(0,0,0,0)');
          g.fillStyle = og;
          g.fillRect(x - 10, y - 10, 20, 20);
        } else {
          const ang = Math.atan2(p1.y - p0.y, p1.x - p0.x);
          g.strokeStyle = '#fef3c7';
          g.lineWidth = 2;
          g.beginPath();
          g.moveTo(x - Math.cos(ang) * 8, y - Math.sin(ang) * 8);
          g.lineTo(x, y);
          g.stroke();
        }
      }
    }
    g.globalCompositeOperation = 'lighter';
    for (const p of parts) {
      g.globalAlpha = 1 - p.life / 0.6;
      g.fillStyle = p.col;
      g.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    for (const p of pops) {
      if (p.t < 0) continue;
      g.globalAlpha = Math.min(1, 2.2 - p.t * 2);
      g.font = '900 15px system-ui, sans-serif';
      g.lineWidth = 3;
      g.strokeStyle = 'rgba(0,0,0,0.7)';
      g.textAlign = 'center';
      g.strokeText(p.text, p.x, p.y - p.t * 26);
      text(g, p.text, p.x, p.y - p.t * 26, '900 15px system-ui, sans-serif', p.col, 'center');
      g.globalAlpha = 1;
    }
    // Header.
    const hg = g.createLinearGradient(0, 0, 0, TOP);
    hg.addColorStop(0, '#0f172a');
    hg.addColorStop(1, '#1e293b');
    g.fillStyle = hg;
    g.fillRect(0, 0, W, TOP);
    text(g, S.fields[c.stage]!, 12, 18, '800 14px system-ui, sans-serif', '#f8fafc', 'left', 220);
    text(g, `${S.battle(c.stage + 1, STAGES)} · ${S.turn(b.turn)}`, 12, 40, '600 11.5px system-ui, sans-serif', '#93c5fd', 'left', 220);
    for (let k = 0; k < BANNERS; k++) {
      const x = W - 20 - k * 18;
      g.fillStyle = '#475569';
      g.fillRect(x, 10, 2, 26);
      g.fillStyle = k < c.banners ? '#3b82f6' : 'rgba(100,116,139,0.4)';
      g.beginPath();
      g.moveTo(x + 2, 10);
      g.lineTo(x + 13, 15);
      g.lineTo(x + 2, 22);
      g.fill();
    }
    text(g, b.phase === 'enemy' ? S.theirs : S.yours, W - 66, 44, '700 11px system-ui, sans-serif', b.phase === 'enemy' ? '#fca5a5' : '#86efac', 'right');
    // Bottom panel.
    g.fillStyle = '#0f172a';
    g.fillRect(0, PANEL, W, H - PANEL);
    const info = aim ?? sel ?? peek;
    if (info) {
      drawUnit(g, info, 28, PANEL + 36);
      text(g, `${info.name ? info.name + ' · ' : ''}${S.kinds[info.kind]} · ${S.lv(info.lv)}`, 52, PANEL + 18, '800 13px system-ui, sans-serif', info.side === 0 ? '#bfdbfe' : '#fecaca', 'left', 210);
      text(g, S.stats(info.hp, info.maxHp, info.atk, info.def, info.mov), 52, PANEL + 38, '600 11px system-ui, sans-serif', '#cbd5e1', 'left', 210);
      if (aim && sel) {
        const f = forecast(b, sel, aim);
        text(g, f.heal ? S.heal(f.heal) : S.forecast(f.dmg, f.kill, f.counter), 52, PANEL + 58, '700 11px system-ui, sans-serif', '#fde68a', 'left', 210);
      } else if (info.side === 0) {
        g.fillStyle = 'rgba(148,163,184,0.25)';
        g.fillRect(52, PANEL + 54, 120, 4);
        g.fillStyle = '#a78bfa';
        g.fillRect(52, PANEL + 54, 1.2 * info.xp, 4);
      }
      text(g, S.terrain[b.map[info.y * COLS + info.x]!]!, 52, PANEL + 76, '600 10.5px system-ui, sans-serif', '#94a3b8', 'left', 210);
    } else if (b.turn === 1 && b.phase === 'player') {
      text(g, S.hint, 14, PANEL + 30, '600 11.5px system-ui, sans-serif', '#cbd5e1', 'left', 240);
    }
    const busy = !!anim || b.phase !== 'player';
    if (sel && from && !sel.acted) btn(g, 272, PANEL + 8, 80, 40, S.cancel, cancel, !busy, '#94a3b8');
    else if (sel && !sel.acted) btn(g, 272, PANEL + 8, 80, 40, S.wait, () => {
      wait(sel!);
      finishUnit();
    }, !busy, '#94a3b8');
    if (sel && from && !sel.acted) btn(g, 186, PANEL + 8, 80, 40, S.wait, () => {
      wait(sel!);
      finishUnit();
    }, !busy, '#94a3b8');
    btn(g, 272, PANEL + 54, 80, 42, S.endTurn, doEndTurn, !busy, '#f97316');
  };

  const drawCamp = (g: CanvasRenderingContext2D) => {
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#1e1b4b');
    bg.addColorStop(0.5, '#312e81');
    bg.addColorStop(1, '#0f172a');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    // A campfire under the stars.
    for (let k = 0; k < 50; k++) {
      g.globalAlpha = 0.3 + 0.7 * hash(k, 3);
      g.fillStyle = '#fff';
      g.fillRect(hash(k, 1) * W, hash(k, 2) * 140, 1.3, 1.3);
    }
    g.globalAlpha = 1;
    const fx = W / 2;
    const fy = 150;
    const gl = g.createRadialGradient(fx, fy, 4, fx, fy, 120);
    gl.addColorStop(0, 'rgba(251,146,60,0.45)');
    gl.addColorStop(1, 'rgba(251,146,60,0)');
    g.fillStyle = gl;
    g.fillRect(fx - 120, fy - 120, 240, 240);
    g.fillStyle = '#44403c';
    g.fillRect(fx - 16, fy + 6, 32, 5);
    const fl = rm() ? 1 : 1 + Math.sin(time * 14) * 0.12;
    g.fillStyle = '#f97316';
    g.beginPath();
    g.ellipse(fx, fy - 6 * fl, 9, 16 * fl, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#fde047';
    g.beginPath();
    g.ellipse(fx, fy - 2 * fl, 4.5, 8 * fl, 0, 0, Math.PI * 2);
    g.fill();
    c.squad.forEach((u, i) => {
      const a = Math.PI * (0.15 + (0.7 * i) / Math.max(1, c.squad.length - 1));
      drawUnit(g, { ...u, acted: false }, fx - Math.cos(a) * 92, fy + 20 + Math.sin(a) * 18);
    });
    text(g, S.camp, W / 2, 26, '800 17px system-ui, sans-serif', '#f8fafc', 'center');
    text(g, S.battle(c.stage + 1, STAGES), W / 2, 46, '600 12px system-ui, sans-serif', '#c7d2fe', 'center');
    let y = 214;
    if (c.boons) {
      text(g, S.pick, W / 2, y, '800 14px system-ui, sans-serif', '#fde68a', 'center');
      y += 16;
      c.boons.forEach((o, i) => {
        const u = c.squad.find((s) => s.id === o.unit);
        const label = o.kind === 'recruit' ? S.boon.recruit(S.kinds[o.cls!]) : S.boon[o.kind](u?.name ?? '');
        btn(g, 20, y, W - 40, 40, label, () => {
          takeBoon(c, i);
          beep(snd(), 988, 180, 'triangle');
          focus = 0;
          save();
        }, true, '#fde047');
        y += 46;
      });
    } else {
      for (const u of c.squad) {
        g.fillStyle = 'rgba(15,23,42,0.6)';
        roundRectPath(g, 14, y, W - 28, 44, 10);
        g.fill();
        drawUnit(g, { ...u, acted: false }, 36, y + 22);
        text(g, `${u.name} · ${S.kinds[u.kind]} · ${S.lv(u.lv)}`, 60, y + 14, '800 12.5px system-ui, sans-serif', '#e0e7ff', 'left', W - 90);
        text(g, S.stats(u.maxHp, u.maxHp, u.atk, u.def, u.mov), 60, y + 31, '600 10.5px system-ui, sans-serif', '#a5b4fc', 'left', W - 90);
        y += 48;
      }
      btn(g, 20, H - 70, W - 40, 54, S.march(S.fields[c.stage]!), () => {
        startBattle(c);
        sel = null;
        aim = null;
        peek = null;
        shown = new Map();
        cur = { x: 4, y: 10 };
        say(S.fields[c.stage]!, 2);
        beep(snd(), 262, 200, 'triangle');
        beep(snd(), 392, 300, 'triangle');
        save();
      }, true, '#3b82f6');
    }
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    btns = [];
    if (c.battle) drawBattle(g);
    else drawCamp(g);
    if (toast.t > 0) {
      g.globalAlpha = Math.min(1, toast.t * 2);
      g.font = '800 15px system-ui, sans-serif';
      const w = Math.min(W - 20, g.measureText(toast.text).width + 30);
      g.fillStyle = 'rgba(15,23,42,0.92)';
      roundRectPath(g, W / 2 - w / 2, 70, w, 32, 16);
      g.fill();
      text(g, toast.text, W / 2, 86.5, '800 14.5px system-ui, sans-serif', '#fde68a', 'center', W - 30);
      g.globalAlpha = 1;
    }
    focus = Math.min(focus, Math.max(0, btns.length - 1));
  };

  const loop = createLoop(update, render, 1 / 60);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    const k = key();
    const saved = restored.has(k) ? null : readJSON<Campaign | null>(k, null);
    restored.add(k);
    if (saved && (saved.phase === 'camp' || saved.phase === 'battle') && Array.isArray(saved.squad)) {
      c = saved;
      ctx.onContinue?.(Math.min(STAGES, c.stage + 1));
    } else {
      const snap = ctx.stage?.().data as Campaign | null | undefined;
      // Back before a battle: the same squad, with every banner restored.
      if (snap && snap.phase === 'camp' && Array.isArray(snap.squad)) c = { ...snap, banners: BANNERS };
      else c = createCampaign(Date.now(), toDifficulty(ctx.variant()));
      writeJSON(k, null);
    }
    sel = null;
    aim = null;
    peek = null;
    from = null;
    anim = null;
    shown = new Map();
    pops = [];
    parts = [];
    ghosts = [];
    endT = -1;
    ended = false;
    lastStatus = '';
    boardFor = null;
    if (c.battle?.phase === 'enemy') anim = { k: 'pause', t: 0, then: runEnemies };
    else if (c.battle && (c.battle.phase === 'won' || c.battle.phase === 'lost')) afterBattleCheck();
    status();
    render();
  };
  reset();
  if (import.meta.env.DEV) Object.assign(window, { __bt: () => c });

  const press = (x: number, y: number) => {
    for (let i = btns.length - 1; i >= 0; i--) {
      const b = btns[i]!;
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        if (b.on) b.act();
        return true;
      }
    }
    return false;
  };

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
      if (!loop.running || endT >= 0) return;
      if (a.type === 'pointer') {
        if (a.phase !== 'up') return;
        keyboard = false;
        if (press(a.x, a.y)) return;
        if (c.battle && a.y >= TOP && a.y < PANEL) tapTile(Math.floor(a.x / T), Math.floor((a.y - TOP) / T));
        return;
      }
      if (!c.battle) {
        if (a.type === 'direction' && a.pressed) {
          keyboard = true;
          const n = btns.length || 1;
          focus = (focus + (a.dir === 'up' || a.dir === 'left' ? n - 1 : 1)) % n;
        } else if (a.type === 'primary') {
          keyboard = true;
          const b = btns[focus];
          if (b?.on) b.act();
        }
        return;
      }
      if (a.type === 'direction' && a.pressed) {
        keyboard = true;
        const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[a.dir];
        cur = { x: Math.max(0, Math.min(COLS - 1, cur.x + d[0]!)), y: Math.max(0, Math.min(ROWS - 1, cur.y + d[1]!)) };
      } else if (a.type === 'primary') {
        keyboard = true;
        tapTile(cur.x, cur.y);
      } else if (a.type === 'digit' && a.value === 0) cancel();
      else if (a.type === 'key' && a.key === 'e') doEndTurn();
      else if (a.type === 'key' && a.key === 'q' && sel && !sel.acted && !anim) {
        wait(sel);
        finishUnit();
      }
    },
    dispose: () => {
      loop.stop();
      save();
    },
  };
}
