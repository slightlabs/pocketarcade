import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { toDifficulty } from '../shared/difficulty';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { STRINGS } from './strings';
import {
  buy,
  cardPrice,
  choices,
  createRun,
  endTurn,
  enter,
  FLOORS,
  fx,
  intent,
  LANES,
  needsTarget,
  play,
  REMOVE_PRICE,
  removeCard,
  rest,
  RELIC_PRICE,
  score,
  takeCard,
  type Card,
  type Foe,
  type Run,
  type Stat,
} from './logic';

export const W = 360;
export const H = 640;
const CW = 78;
const CH = 112;
interface Btn { x: number; y: number; w: number; h: number; act: () => void; on: boolean }
const TYPE_COL = { atk: ['#7f1d1d', '#f87171'], skl: ['#1e3a8a', '#60a5fa'], pow: ['#713f12', '#facc15'] } as const;
const ACT_BG = [['#1c2a1e', '#0b1210'], ['#2a1c2e', '#100b12'], ['#2e1c14', '#120a07']];
// Body colour, size and features for each foe.
const LOOK: Record<string, [string, number, number]> = {
  slime: ['#65a30d', 26, 0], raider: ['#a16207', 28, 1], bats: ['#57534e', 18, 2], cultist: ['#7e22ce', 28, 3],
  knight: ['#64748b', 32, 4], witch: ['#4d7c0f', 28, 5], golem: ['#78716c', 40, 4], wraith: ['#a5b4fc', 30, 2],
  drake: ['#b91c1c', 40, 2], sentinel: ['#0e7490', 36, 4], king: ['#3f3f46', 46, 6], hag: ['#365314', 48, 5], titan: ['#44403c', 56, 6],
};

export default function createRuneward(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const key = () => `runeward:save:${toDifficulty(ctx.variant())}`;
  const restored = new Set<string>();
  let r: Run = createRun(Date.now(), toDifficulty(ctx.variant()));
  let sel = -1;
  let target = 0;
  let grid: '' | 'up' | 'rm' = '';
  let btns: Btn[] = [];
  let focus = 0;
  let keyboard = false;
  let time = 0;
  let toast = { text: '', t: 0 };
  let pops: { x: number; y: number; text: string; col: string; t: number }[] = [];
  let shake: number[] = [];
  let hurt = 0;
  let endT = -1;
  let ended = false;
  let lastStatus = '';
  const rm = () => ctx.settings.reducedMotion;
  const snd = () => ctx.settings.sound;
  const say = (text: string, t = 2.2) => (toast = { text, t });
  const save = () => writeJSON(key(), r.phase === 'over' || r.phase === 'won' ? null : r);
  const status = () => {
    ctx.onScore(score(r));
    const st = S.status(r.act + 1, Math.max(0, r.floor + 1), r.hp);
    if (st !== lastStatus) {
      lastStatus = st;
      ctx.onStatus?.(st);
    }
  };
  const foeX = (i: number, n: number) => W / 2 + (i - (n - 1) / 2) * (n > 2 ? 112 : 140);
  const FOE_Y = 200;

  /** Run an action and turn the changes it made into hit numbers and sounds. */
  const watch = (fn: () => void) => {
    const f = r.fight;
    const before = f ? f.foes.map((e) => e.hp) : [];
    const hp = r.hp;
    fn();
    const g = r.fight ?? f;
    if (g) g.foes.forEach((e, i) => {
      const d = (before[i] ?? e.hp) - e.hp;
      if (d > 0) {
        pops.push({ x: foeX(i, g.foes.length), y: FOE_Y - 30, text: `-${d}`, col: '#fde68a', t: 0 });
        shake[i] = 0.3;
        beep(snd(), 200 + Math.random() * 80, 60, 'square', 0.03);
      }
    });
    if (r.hp < hp) {
      pops.push({ x: 70, y: 380, text: `-${hp - r.hp}`, col: '#fca5a5', t: 0 });
      hurt = 0.4;
      haptic(ctx.settings.vibration, 30);
      beep(snd(), 120, 160, 'sawtooth', 0.04);
    } else if (r.hp > hp) pops.push({ x: 70, y: 380, text: `+${r.hp - hp}`, col: '#86efac', t: 0 });
    if (r.phase === 'over' || r.phase === 'won') {
      endT = 0;
      say(r.phase === 'won' ? S.won : S.lost, 4);
      ctx.onShareText?.(S.share(r.phase === 'won', r.act + 1, score(r)));
      beep(snd(), r.phase === 'won' ? 1318 : 80, 900, 'triangle');
    } else if (f && !r.fight) {
      beep(snd(), 784, 160, 'triangle');
      beep(snd(), 1046, 300, 'triangle');
    }
    sel = -1;
    focus = 0;
    save();
    status();
  };

  const tapCard = (i: number) => {
    const f = r.fight;
    if (!f) return;
    const c = f.hand[i];
    if (!c || fx(c).cost > f.en) {
      beep(snd(), 110, 60, 'square', 0.02);
      return;
    }
    const live = f.foes.filter((e) => e.hp > 0);
    if (needsTarget(c) && live.length > 1 && sel !== i) {
      sel = i;
      if (!(f.foes[target]?.hp)) target = f.foes.indexOf(live[0]!);
      say(S.target, 1.2);
      return;
    }
    const t = sel === i ? target : f.foes.findIndex((e) => e.hp > 0);
    watch(() => play(r, i, t));
    beep(snd(), 520, 50, 'triangle', 0.02);
  };

  const update = (dt: number) => {
    time += dt;
    toast.t = Math.max(0, toast.t - dt);
    hurt = Math.max(0, hurt - dt);
    shake = shake.map((v) => Math.max(0, v - dt));
    for (const p of pops) p.t += dt;
    pops = pops.filter((p) => p.t < 1);
    status();
    if (endT >= 0) {
      endT += dt;
      if (endT > 2.5 && !ended) {
        ended = true;
        writeJSON(key(), null);
        loop.stop();
        render();
        ctx.onGameOver(score(r));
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
  const btn = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, label: string, act: () => void, on = true, accent = '#a78bfa') => {
    const i = btns.length;
    btns.push({ x, y, w, h, act, on });
    g.globalAlpha = on ? 1 : 0.4;
    g.fillStyle = 'rgba(17,12,24,0.9)';
    roundRectPath(g, x, y, w, h, 10);
    g.fill();
    g.strokeStyle = accent;
    g.lineWidth = 1.5;
    g.stroke();
    if (keyboard && focus === i) {
      g.strokeStyle = '#fde047';
      g.lineWidth = 2.5;
      roundRectPath(g, x - 3, y - 3, w + 6, h + 6, 12);
      g.stroke();
    }
    if (label) text(g, label, x + w / 2, y + h / 2 + 1, '700 12.5px system-ui, sans-serif', '#f5f3ff', 'center', w - 8);
    g.globalAlpha = 1;
  };
  const lines = (c: Card) => {
    const d = fx(c);
    const out: string[] = [];
    if (d.dmg) out.push(S.fx.dmg(d.dmg, d.hits ?? 1, !!d.aoe));
    if (d.blk) out.push(S.fx.blk(d.blk));
    if (d.burn) out.push(S.fx.burn(d.burn, !!d.aoe));
    if (d.weak) out.push(S.fx.weak(d.weak, !!d.aoe));
    if (d.expo) out.push(S.fx.expo(d.expo));
    if (d.draw) out.push(S.fx.draw(d.draw));
    if (d.en) out.push(S.fx.en(d.en));
    if (d.heal) out.push(S.fx.heal(d.heal));
    if (d.self) out.push(S.fx.self(d.self));
    if (d.might) out.push(S.fx.might(d.might));
    if (d.fort) out.push(S.fx.fort(d.fort));
    if (d.pyre) out.push(S.fx.pyre(d.pyre));
    if (d.exhaust) out.push(S.fx.exhaust);
    return out;
  };

  const drawCard = (g: CanvasRenderingContext2D, c: Card, x: number, y: number, w = CW, h = CH, ok = true) => {
    const d = fx(c);
    const [dark, lite] = TYPE_COL[d.type];
    g.globalAlpha = ok ? 1 : 0.55;
    g.fillStyle = 'rgba(0,0,0,0.4)';
    roundRectPath(g, x + 2, y + 4, w, h, 9);
    g.fill();
    const bg = g.createLinearGradient(0, y, 0, y + h);
    bg.addColorStop(0, dark);
    bg.addColorStop(1, '#0c0a12');
    g.fillStyle = bg;
    roundRectPath(g, x, y, w, h, 9);
    g.fill();
    g.strokeStyle = c.up ? '#86efac' : lite;
    g.lineWidth = 2;
    g.stroke();
    // Art: a rune for the card type.
    const ax = x + w / 2;
    const ay = y + h * 0.36;
    const gl = g.createRadialGradient(ax, ay, 1, ax, ay, w * 0.32);
    gl.addColorStop(0, lite + '88');
    gl.addColorStop(1, lite + '00');
    g.fillStyle = gl;
    g.fillRect(ax - w * 0.32, ay - w * 0.32, w * 0.64, w * 0.64);
    g.strokeStyle = '#f5f3ff';
    g.lineWidth = 2;
    g.beginPath();
    if (d.type === 'atk') {
      g.moveTo(ax - 9, ay + 9);
      g.lineTo(ax + 9, ay - 9);
      g.moveTo(ax + 2, ay - 9);
      g.lineTo(ax + 9, ay - 9);
      g.lineTo(ax + 9, ay - 2);
    } else if (d.type === 'skl') {
      g.moveTo(ax, ay - 10);
      g.lineTo(ax + 9, ay - 5);
      g.lineTo(ax + 7, ay + 6);
      g.lineTo(ax, ay + 11);
      g.lineTo(ax - 7, ay + 6);
      g.lineTo(ax - 9, ay - 5);
      g.closePath();
    } else {
      for (let k = 0; k < 5; k++) {
        const a = -Math.PI / 2 + (k * 4 * Math.PI) / 5;
        g.lineTo(ax + Math.cos(a) * 10, ay + Math.sin(a) * 10);
      }
      g.closePath();
    }
    g.stroke();
    text(g, S.cards[c.id]! + (c.up ? '+' : ''), x + w / 2, y + 14, '800 10.5px system-ui, sans-serif', c.up ? '#bbf7d0' : '#fafafa', 'center', w - 22);
    lines(c).forEach((l, k) => text(g, l, x + w / 2, y + h * 0.6 + k * 12, '600 9px system-ui, sans-serif', '#e9d5ff', 'center', w - 6));
    g.fillStyle = '#0c0a12';
    g.beginPath();
    g.arc(x + 4, y + 4, 10, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#fbbf24';
    g.stroke();
    text(g, String(d.cost), x + 4, y + 5, '900 12px system-ui, sans-serif', '#fde68a', 'center');
    g.globalAlpha = 1;
  };

  const pips = (g: CanvasRenderingContext2D, st: Stat, x: number, y: number) => {
    const list: [string, number][] = [['#fb923c', st.burn], ['#a3e635', st.weak], ['#f472b6', st.expo], ['#f87171', st.might], ['#60a5fa', st.fort], ['#facc15', st.pyre]];
    let k = 0;
    for (const [col, n] of list) {
      if (n <= 0) continue;
      g.fillStyle = col;
      g.beginPath();
      g.arc(x + k * 22, y, 7, 0, Math.PI * 2);
      g.fill();
      text(g, String(n), x + k * 22, y + 0.5, '800 9px system-ui, sans-serif', '#0c0a12', 'center');
      k++;
    }
  };

  const drawFoe = (g: CanvasRenderingContext2D, e: Foe, x: number, y: number, i: number) => {
    const [col, z, feat] = LOOK[e.kind]!;
    const dead = e.hp <= 0;
    g.globalAlpha = dead ? 0.15 : 1;
    if (shake[i] && !rm()) x += Math.sin(time * 80) * 4 * shake[i]!;
    const bob = rm() ? 0 : Math.sin(time * 2 + i) * 3;
    g.fillStyle = 'rgba(0,0,0,0.4)';
    g.beginPath();
    g.ellipse(x, y + z + 8, z * 0.9, z * 0.25, 0, 0, Math.PI * 2);
    g.fill();
    const yy = y + bob;
    if (feat === 2) {
      g.fillStyle = col;
      const fl = rm() ? 0 : Math.sin(time * 10 + i) * 6;
      for (const sd of [-1, 1]) {
        g.beginPath();
        g.moveTo(x + sd * z * 0.4, yy - z * 0.2);
        g.lineTo(x + sd * z * 1.4, yy - z * 0.7 - fl);
        g.lineTo(x + sd * z * 1.1, yy + z * 0.2);
        g.fill();
      }
    }
    const bg = g.createRadialGradient(x - z * 0.3, yy - z * 0.4, 2, x, yy, z * 1.1);
    bg.addColorStop(0, '#ffffff55');
    bg.addColorStop(0.3, col);
    bg.addColorStop(1, '#00000088');
    g.fillStyle = bg;
    g.beginPath();
    if (feat === 0) g.ellipse(x, yy + z * 0.3, z, z * 0.75, 0, Math.PI, 0);
    else g.ellipse(x, yy, z * 0.78, z, 0, 0, Math.PI * 2);
    g.fill();
    if (feat === 0) g.fillRect(x - z, yy + z * 0.28, z * 2, 3);
    if (feat === 3 || feat === 6) {
      g.fillStyle = '#e7e5e4';
      for (const sd of [-1, 1]) {
        g.beginPath();
        g.moveTo(x + sd * z * 0.3, yy - z * 0.8);
        g.lineTo(x + sd * z * 0.75, yy - z * 1.35);
        g.lineTo(x + sd * z * 0.55, yy - z * 0.7);
        g.fill();
      }
    }
    if (feat === 6) {
      g.fillStyle = '#fbbf24';
      g.beginPath();
      g.moveTo(x - z * 0.35, yy - z * 0.85);
      for (let k = 0; k < 5; k++) g.lineTo(x - z * 0.35 + k * z * 0.175, yy - z * (k % 2 ? 0.95 : 1.2));
      g.lineTo(x + z * 0.35, yy - z * 0.85);
      g.fill();
    }
    if (feat === 5) {
      g.fillStyle = '#1c1917';
      g.beginPath();
      g.moveTo(x - z * 0.8, yy - z * 0.7);
      g.lineTo(x + z * 0.8, yy - z * 0.7);
      g.lineTo(x + z * 0.1, yy - z * 1.6);
      g.fill();
    }
    if (feat === 4) {
      g.strokeStyle = 'rgba(255,255,255,0.35)';
      g.lineWidth = 2;
      for (let k = -1; k <= 1; k++) {
        g.beginPath();
        g.moveTo(x - z * 0.6, yy + k * z * 0.4);
        g.lineTo(x + z * 0.6, yy + k * z * 0.4);
        g.stroke();
      }
    }
    // Glowing eyes.
    g.fillStyle = e.kind === 'wraith' ? '#e0e7ff' : '#fde047';
    g.shadowColor = g.fillStyle;
    g.shadowBlur = 8;
    g.fillRect(x - z * 0.32, yy - z * 0.25, z * 0.18, z * 0.12);
    g.fillRect(x + z * 0.14, yy - z * 0.25, z * 0.18, z * 0.12);
    g.shadowBlur = 0;
    if (dead) {
      g.globalAlpha = 1;
      return;
    }
    // Intent.
    const m = intent(e);
    const iy = y - z - 30;
    g.fillStyle = 'rgba(12,10,18,0.85)';
    roundRectPath(g, x - 26, iy - 12, 52, 24, 12);
    g.fill();
    const icol = m.k === 'atk' ? '#f87171' : m.k === 'blk' ? '#60a5fa' : m.k === 'buff' ? '#f87171' : m.k === 'weak' ? '#a3e635' : '#fb923c';
    const f = r.fight!;
    const label = m.k === 'atk' ? `⚔${Math.max(0, Math.floor((m.n + e.might) * (e.weak > 0 ? 0.75 : 1) * (f.me.expo > 0 ? 1.5 : 1)))}${m.hits ? `×${m.hits}` : ''}` : m.k === 'blk' ? `◆${m.n}` : m.k === 'buff' ? `▲${m.n}` : m.k === 'weak' ? `↓${m.n}` : `♨${m.n}`;
    text(g, label, x, iy + 1, '800 12px system-ui, sans-serif', icol, 'center', 50);
    // Health.
    const bw = Math.max(60, z * 1.6);
    g.fillStyle = 'rgba(0,0,0,0.6)';
    roundRectPath(g, x - bw / 2, y + z + 16, bw, 10, 5);
    g.fill();
    g.fillStyle = '#dc2626';
    roundRectPath(g, x - bw / 2, y + z + 16, Math.max(4, (bw * e.hp) / e.max), 10, 5);
    g.fill();
    text(g, `${e.hp}/${e.max}${e.blk ? `  ◆${e.blk}` : ''}`, x, y + z + 21.5, '800 9px system-ui, sans-serif', '#fff', 'center');
    text(g, S.foes[e.kind]!, x, y + z + 36, '700 10px system-ui, sans-serif', '#d6d3d1', 'center', 108);
    pips(g, e, x - 22, y + z + 50);
    if (sel >= 0 && i === target) {
      g.strokeStyle = `rgba(253,224,71,${0.6 + 0.4 * Math.sin(time * 8)})`;
      g.lineWidth = 2.5;
      g.beginPath();
      g.ellipse(x, y + z + 8, z, z * 0.32, 0, 0, Math.PI * 2);
      g.stroke();
    }
    btns.push({ x: x - z - 10, y: y - z - 10, w: z * 2 + 20, h: z * 2 + 30, on: true, act: () => {
      if (sel >= 0) {
        target = i;
        tapCard(sel);
      }
    } });
  };

  const header = (g: CanvasRenderingContext2D, title: string) => {
    g.fillStyle = 'rgba(12,10,18,0.8)';
    g.fillRect(0, 0, W, 48);
    text(g, title, 12, 16, '800 14px system-ui, sans-serif', '#f5f3ff');
    text(g, `♥ ${r.hp}/${r.max}   ● ${r.gold}   ${S.deck(r.deck.length)}`, 12, 35, '700 11.5px system-ui, sans-serif', '#c4b5fd');
    r.relics.forEach((rl, k) => {
      g.fillStyle = rl === 'crown' ? '#fbbf24' : '#a78bfa';
      g.beginPath();
      g.arc(W - 16 - k * 18, 24, 7, 0, Math.PI * 2);
      g.fill();
      text(g, S.relics[rl][0][0]!, W - 16 - k * 18, 24.5, '800 8px system-ui, sans-serif', '#0c0a12', 'center');
    });
  };

  const drawFight = (g: CanvasRenderingContext2D) => {
    const f = r.fight!;
    f.foes.forEach((e, i) => drawFoe(g, e, foeX(i, f.foes.length), FOE_Y, i));
    // You.
    g.fillStyle = 'rgba(12,10,18,0.75)';
    roundRectPath(g, 10, 350, W - 20, 56, 12);
    g.fill();
    g.fillStyle = 'rgba(0,0,0,0.6)';
    roundRectPath(g, 20, 362, 150, 12, 6);
    g.fill();
    g.fillStyle = '#22c55e';
    roundRectPath(g, 20, 362, Math.max(6, (150 * r.hp) / r.max), 12, 6);
    g.fill();
    text(g, `${r.hp}/${r.max}`, 95, 368.5, '800 9.5px system-ui, sans-serif', '#fff', 'center');
    if (f.blk) text(g, `◆ ${f.blk}`, 178, 368, '800 13px system-ui, sans-serif', '#93c5fd');
    pips(g, f.me, 28, 392);
    const eg = g.createRadialGradient(W - 42, 378, 2, W - 42, 378, 22);
    eg.addColorStop(0, '#fef08a');
    eg.addColorStop(1, '#b45309');
    g.fillStyle = eg;
    g.beginPath();
    g.arc(W - 42, 378, 20, 0, Math.PI * 2);
    g.fill();
    text(g, String(f.en), W - 42, 379, '900 18px system-ui, sans-serif', '#1c1917', 'center');
    // Hand, fanned.
    const n = f.hand.length;
    const span = Math.min(W - CW - 16, (n - 1) * (CW + 4));
    f.hand.forEach((c, i) => {
      const x = 8 + (n > 1 ? (i * span) / (n - 1) : (W - CW) / 2 - 8) + (n > 1 ? (W - 16 - CW - span) / 2 : 0);
      const lift = i === sel ? -18 : 0;
      const y = 430 + lift + (n > 1 && !rm() ? Math.abs(i - (n - 1) / 2) * 3 : 0);
      drawCard(g, c, x, y, CW, CH, fx(c).cost <= f.en);
      if (keyboard && focus === i) {
        g.strokeStyle = '#fde047';
        g.lineWidth = 2;
        roundRectPath(g, x - 2, y - 2, CW + 4, CH + 4, 10);
        g.stroke();
      }
    });
    // Hit areas, rightmost card on top.
    f.hand.forEach((_, i) => {
      const x = 8 + (n > 1 ? (i * span) / (n - 1) : (W - CW) / 2 - 8) + (n > 1 ? (W - 16 - CW - span) / 2 : 0);
      const next = i < n - 1 ? 8 + ((i + 1) * span) / (n - 1) + (W - 16 - CW - span) / 2 : x + CW;
      btns.push({ x, y: 420, w: Math.max(12, next - x), h: CH + 20, on: true, act: () => tapCard(i) });
    });
    text(g, `▤ ${f.draw.length}`, 16, 600, '700 11px system-ui, sans-serif', '#a1a1aa');
    text(g, `▥ ${f.disc.length}`, 60, 600, '700 11px system-ui, sans-serif', '#a1a1aa');
    btn(g, W - 128, 578, 118, 48, S.endTurn, () => watch(() => endTurn(r)), true, '#f97316');
    if (hurt > 0) {
      g.fillStyle = `rgba(220,38,38,${hurt * 0.5})`;
      g.fillRect(0, 0, W, H);
    }
  };

  const drawMap = (g: CanvasRenderingContext2D) => {
    const top = 100;
    const gap = (H - top - 40) / (FLOORS - 1);
    const pos = (i: number) => {
      const nd = r.map[i]!;
      return [40 + (nd.lane * (W - 80)) / (LANES - 1), H - 40 - nd.f * gap] as const;
    };
    g.strokeStyle = 'rgba(196,181,253,0.25)';
    g.lineWidth = 2;
    g.setLineDash([4, 5]);
    r.map.forEach((nd, i) => nd.next.forEach((j) => {
      const [x0, y0] = pos(i);
      const [x1, y1] = pos(j);
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x1, y1);
      g.stroke();
    }));
    g.setLineDash([]);
    const open = choices(r);
    r.map.forEach((nd, i) => {
      const [x, y] = pos(i);
      const can = open.includes(i);
      const here = i === r.at;
      const z = nd.kind === 'boss' ? 26 : 16;
      if (can) {
        g.fillStyle = `rgba(250,204,21,${0.25 + 0.2 * Math.sin(time * 4)})`;
        g.beginPath();
        g.arc(x, y, z + 8, 0, Math.PI * 2);
        g.fill();
      }
      const col = { fight: '#a8a29e', elite: '#f87171', rest: '#fb923c', shop: '#facc15', chest: '#fbbf24', event: '#a78bfa', boss: '#dc2626' }[nd.kind];
      g.fillStyle = nd.f < r.floor || (nd.f === r.floor && !here) ? '#27272a' : '#1c1917';
      g.beginPath();
      g.arc(x, y, z, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = here ? '#fde047' : col;
      g.lineWidth = here ? 3 : 2;
      g.stroke();
      const glyph = { fight: '⚔', elite: '☠', rest: '♨', shop: '●', chest: '▣', event: '?', boss: '♛' }[nd.kind];
      text(g, glyph, x, y + 1, `800 ${nd.kind === 'boss' ? 22 : 14}px system-ui, sans-serif`, col, 'center');
      if (can) btns.push({ x: x - z - 6, y: y - z - 6, w: z * 2 + 12, h: z * 2 + 12, on: true, act: () => {
        watch(() => enter(r, i));
        if (r.map[i]!.kind === 'event') say(S.mystery[r.note]!, 3);
        else say(S.kinds[r.map[i]!.kind], 1.2);
      } });
    });
    header(g, `${S.act(r.act + 1)} · ${S.foes[['king', 'hag', 'titan'][r.act]!]}`);
  };

  const drawGrid = (g: CanvasRenderingContext2D) => {
    text(g, grid === 'up' ? S.chooseUp : S.chooseRemove, W / 2, 68, '800 14px system-ui, sans-serif', '#fde68a', 'center');
    r.deck.forEach((c, i) => {
      const x = 10 + (i % 4) * 86;
      const y = 84 + Math.floor(i / 4) * 66;
      const ok = grid === 'rm' || !c.up;
      drawCard(g, c, x, y, 80, 60, ok);
      btns.push({ x, y, w: 80, h: 60, on: ok, act: () => {
        watch(() => (grid === 'up' ? rest(r, i) : removeCard(r, i)));
        grid = '';
      } });
    });
    btn(g, 20, H - 60, W - 40, 46, S.skip, () => (grid = ''), true, '#71717a');
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    btns = [];
    const [a, b] = ACT_BG[r.act]!;
    const bg = g.createRadialGradient(W / 2, 220, 20, W / 2, 300, 520);
    bg.addColorStop(0, a!);
    bg.addColorStop(1, b!);
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    // Drifting embers.
    for (let k = 0; k < 24; k++) {
      const x = (k * 97 + Math.sin(time * 0.4 + k) * 20) % W;
      const y = H - ((time * (12 + (k % 5) * 6) + k * 61) % H);
      g.fillStyle = `rgba(251,146,60,${0.15 + (k % 3) * 0.1})`;
      g.fillRect(x, y, 2, 2);
    }
    if (grid) {
      header(g, grid === 'up' ? S.rest : S.shop);
      drawGrid(g);
    } else if (r.phase === 'fight' && r.fight) {
      header(g, `${S.act(r.act + 1)} · ${S.kinds[r.fight.reward]}`);
      drawFight(g);
    } else if (r.phase === 'reward' && r.offer) {
      header(g, S.pick);
      const o = r.offer;
      text(g, S.gold(o.gold), W / 2, 80, '800 15px system-ui, sans-serif', '#fde047', 'center');
      if (o.relic) {
        text(g, `✦ ${S.relics[o.relic][0]}`, W / 2, 108, '800 14px system-ui, sans-serif', '#c4b5fd', 'center');
        text(g, S.relics[o.relic][1], W / 2, 126, '600 11px system-ui, sans-serif', '#a1a1aa', 'center');
      }
      o.cards.forEach((id, i) => {
        const x = 18 + i * 112;
        drawCard(g, { id, up: false }, x, 170, 100, 144);
        btns.push({ x, y: 170, w: 100, h: 144, on: true, act: () => watch(() => takeCard(r, id)) });
      });
      btn(g, 20, H - 76, W - 40, 52, o.cards.length ? S.skip : S.take, () => watch(() => takeCard(r, null)), true, '#71717a');
    } else if (r.phase === 'rest') {
      header(g, S.rest);
      const fy = 230;
      const fl = rm() ? 1 : 1 + Math.sin(time * 13) * 0.12;
      const gl = g.createRadialGradient(W / 2, fy, 4, W / 2, fy, 130);
      gl.addColorStop(0, 'rgba(251,146,60,0.5)');
      gl.addColorStop(1, 'rgba(251,146,60,0)');
      g.fillStyle = gl;
      g.fillRect(W / 2 - 130, fy - 130, 260, 260);
      g.fillStyle = '#f97316';
      g.beginPath();
      g.ellipse(W / 2, fy - 10 * fl, 16, 30 * fl, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#fde047';
      g.beginPath();
      g.ellipse(W / 2, fy - 4 * fl, 8, 15 * fl, 0, 0, Math.PI * 2);
      g.fill();
      btn(g, 30, 360, W - 60, 56, S.heal(Math.min(r.max - r.hp, Math.ceil(r.max * 0.3))), () => watch(() => rest(r, -1)), true, '#22c55e');
      btn(g, 30, 430, W - 60, 56, S.upgrade, () => (grid = 'up'), r.deck.some((c) => !c.up), '#86efac');
    } else if (r.phase === 'shop' && r.shop) {
      header(g, S.shop);
      const sh = r.shop;
      sh.cards.forEach((id, i) => {
        const x = 18 + i * 112;
        drawCard(g, { id, up: false }, x, 66, 100, 144, r.gold >= cardPrice(id));
        text(g, `● ${cardPrice(id)}`, x + 50, 224, '800 13px system-ui, sans-serif', '#fde047', 'center');
        btns.push({ x, y: 66, w: 100, h: 144, on: r.gold >= cardPrice(id), act: () => watch(() => buy(r, i)) });
      });
      if (sh.relic) {
        btn(g, 20, 252, W - 40, 60, '', () => watch(() => buy(r, 'relic')), r.gold >= RELIC_PRICE, '#c4b5fd');
        text(g, `✦ ${S.relics[sh.relic][0]} · ● ${RELIC_PRICE}`, W / 2, 272, '800 13px system-ui, sans-serif', '#f5f3ff', 'center');
        text(g, S.relics[sh.relic][1], W / 2, 292, '600 11px system-ui, sans-serif', '#a1a1aa', 'center');
      }
      btn(g, 20, 326, W - 40, 50, S.remove(REMOVE_PRICE), () => (grid = 'rm'), !sh.removed && r.gold >= REMOVE_PRICE && r.deck.length > 5, '#f87171');
      btn(g, 20, H - 76, W - 40, 52, S.leave, () => watch(() => buy(r, 'leave')), true, '#71717a');
    } else drawMap(g);
    for (const p of pops) {
      g.globalAlpha = 1 - p.t;
      text(g, p.text, p.x, p.y - p.t * 30, '900 18px system-ui, sans-serif', p.col, 'center');
    }
    g.globalAlpha = 1;
    if (toast.t > 0) {
      g.globalAlpha = Math.min(1, toast.t * 2);
      g.font = '800 14px system-ui, sans-serif';
      const w = Math.min(W - 20, g.measureText(toast.text).width + 30);
      g.fillStyle = 'rgba(12,10,18,0.92)';
      roundRectPath(g, W / 2 - w / 2, 56, w, 30, 15);
      g.fill();
      text(g, toast.text, W / 2, 71.5, '800 13.5px system-ui, sans-serif', '#fde68a', 'center', W - 30);
      g.globalAlpha = 1;
    }
    focus = Math.min(focus, Math.max(0, btns.length - 1));
  };

  const loop = createLoop(update, render, 1 / 30);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    const k = key();
    const saved = restored.has(k) ? null : readJSON<Run | null>(k, null);
    restored.add(k);
    if (saved && saved.phase !== 'over' && saved.phase !== 'won' && Array.isArray(saved.deck)) r = saved;
    else {
      r = createRun(Date.now(), toDifficulty(ctx.variant()));
      writeJSON(k, null);
    }
    sel = -1;
    grid = '';
    pops = [];
    shake = [];
    endT = -1;
    ended = false;
    lastStatus = '';
    status();
    render();
  };
  reset();
  if (import.meta.env.DEV) Object.assign(window, { __rw: () => r });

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
        for (let i = btns.length - 1; i >= 0; i--) {
          const b = btns[i]!;
          if (a.x >= b.x && a.x <= b.x + b.w && a.y >= b.y && a.y <= b.y + b.h) {
            if (b.on) b.act();
            return;
          }
        }
        sel = -1;
      } else if (a.type === 'direction' && a.pressed) {
        keyboard = true;
        const f = r.fight;
        if (f && sel >= 0 && (a.dir === 'left' || a.dir === 'right')) {
          const live = f.foes.map((e, i) => (e.hp > 0 ? i : -1)).filter((i) => i >= 0);
          target = live[(live.indexOf(target) + (a.dir === 'left' ? live.length - 1 : 1)) % live.length] ?? 0;
          return;
        }
        const n = btns.length || 1;
        focus = (focus + (a.dir === 'up' || a.dir === 'left' ? n - 1 : 1)) % n;
      } else if (a.type === 'primary') {
        keyboard = true;
        const b = btns[focus];
        if (r.fight && sel >= 0) tapCard(sel);
        else if (b?.on) b.act();
      } else if (a.type === 'digit' && r.fight && !grid) {
        keyboard = true;
        if (a.value >= 1) tapCard(a.value - 1);
        else sel = -1;
      } else if (a.type === 'key' && a.key === 'e' && r.fight) watch(() => endTurn(r));
    },
    dispose: () => {
      loop.stop();
      save();
    },
  };
}
