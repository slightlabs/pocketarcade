import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { palette, prepareContext, roundRectPath } from '../shared/canvas';
import { createRng } from '../shared/math';
import { beep, haptic } from '../shared/sound';
import { toDifficulty } from '../shared/difficulty';
import { dailyRng } from '../shared/daily';
import {
  build,
  COLS,
  createWardState,
  describeWave,
  ENTRY,
  EXIT,
  MAX_LEVEL,
  placeProblem,
  ROWS,
  routeFromEntry,
  sell,
  sellValue,
  startWave,
  step,
  TOWER_KINDS,
  TOWERS,
  towerAt,
  towerStats,
  upgrade,
  upgradeCost,
  WAVES,
  type Enemy,
  type TowerKind,
  type WardState,
  packWard,
  unpackWard,
} from './logic';
import { pickStrings } from '../shared/i18n';
import { STRINGS } from './strings';

export const W = 360;
export const H = 640;
const CELL = 36;
const GX = (W - CELL * COLS) / 2;
const GY = 40;
const GRID_BOTTOM = GY + CELL * ROWS;
const SLOT = { y: GRID_BOTTOM + 8, h: 58, w: 78, gap: 4 };
const ACT = { y: SLOT.y + SLOT.h + 8, h: 48 };
const START = { x: GX, w: 228 };
const SPEED = { x: GX + 236, w: CELL * COLS - 236 };

const COLOR: Record<TowerKind, string> = { beam: '#2dd4bf', pulse: '#a78bfa', frost: '#7dd3fc', prism: '#fbbf24' };

const slotX = (i: number) => GX + i * (SLOT.w + SLOT.gap);
const cx = (c: number) => GX + c * CELL + CELL / 2;
const cy = (r: number) => GY + r * CELL + CELL / 2;

export default function createLumenWard(ctx: GameContext): Game {
  const S = pickStrings(STRINGS, ctx.locale());
  const rng = createRng();
  const fresh = () => unpackWard(ctx.stage?.().data, toDifficulty(ctx.variant())) ?? createWardState(ctx.daily ? dailyRng(ctx.daily, 'lumen-ward') : rng, toDifficulty(ctx.variant()));
  let s: WardState = fresh();
  let sel: { c: number; r: number } | null = null;
  let pick: TowerKind | null = null;
  let hover: { c: number; r: number } | null = null;
  let keyboard = false;
  let speed = 1;
  let toast = { text: '', t: 0 };
  let time = 0;
  let endT = -1;
  let lastLives = s.lives;

  const say = (text: string) => (toast = { text, t: 1.8 });
  const status = () => ctx.onStatus?.(S.status(s.wave, WAVES, s.lives, s.gold));

  const update = (dt: number) => {
    time += dt;
    toast.t = Math.max(0, toast.t - dt);
    const before = { gold: s.gold, kills: s.kills, phase: s.phase };
    step(s, dt * speed);
    for (const f of s.fx) f.age += dt;
    s.fx = s.fx.filter((f) => f.age < (f.kind === 'leak' ? 0.5 : f.kind === 'pop' ? 0.45 : 0.3));
    if (s.kills > before.kills) beep(ctx.settings.sound, 520 + Math.random() * 200, 40, 'triangle');
    if (s.lives < lastLives) {
      beep(ctx.settings.sound, 140, 160, 'sawtooth');
      haptic(ctx.settings.vibration, 40);
    }
    lastLives = s.lives;
    if (before.phase === 'wave' && s.phase === 'build') {
      beep(ctx.settings.sound, 880, 120, 'triangle');
      say(S.held(s.wave, 20 + 4 * s.wave));
      ctx.onStage?.(s.wave + 1, packWard(s));
      speed = 1;
    }
    if (before.gold !== s.gold || before.phase !== s.phase) {
      ctx.onScore(s.score);
      status();
    }
    if ((s.phase === 'won' || s.phase === 'lost') && endT < 0) {
      endT = 0;
      if (s.phase === 'won') ctx.onStage?.(1);
      beep(ctx.settings.sound, s.phase === 'won' ? 1046 : 110, 400, 'triangle');
      haptic(ctx.settings.vibration, s.phase === 'won' ? [30, 40, 30, 40, 60] : 120);
      ctx.onShareText?.(
        s.phase === 'won'
          ? S.shareWon(WAVES, s.lives, s.score)
          : S.shareLost(s.wave, s.score),
      );
    }
    if (endT >= 0) {
      endT += dt;
      if (endT > 1.6) {
        endT = -1;
        loop.stop();
        render();
        ctx.onScore(s.score);
        ctx.onGameOver(s.score);
      }
    }
  };

  // ---------- drawing ----------

  const drawTower = (g: CanvasRenderingContext2D, kind: TowerKind, x: number, y: number, level: number, alpha = 1) => {
    g.globalAlpha = alpha;
    g.fillStyle = '#1e2b52';
    roundRectPath(g, x - 15, y - 15, 30, 30, 7);
    g.fill();
    const col = COLOR[kind];
    g.fillStyle = col;
    g.strokeStyle = col;
    g.lineWidth = 2.5;
    g.beginPath();
    if (kind === 'beam') {
      g.moveTo(x, y - 10);
      g.lineTo(x + 9, y + 8);
      g.lineTo(x - 9, y + 8);
      g.closePath();
      g.fill();
    } else if (kind === 'pulse') {
      g.arc(x, y, 5, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.arc(x, y, 10, 0, Math.PI * 2);
      g.stroke();
    } else if (kind === 'frost') {
      for (let k = 0; k < 3; k++) {
        const a = (k * Math.PI) / 3;
        g.moveTo(x + Math.cos(a) * 10, y + Math.sin(a) * 10);
        g.lineTo(x - Math.cos(a) * 10, y - Math.sin(a) * 10);
      }
      g.stroke();
    } else {
      g.moveTo(x, y - 11);
      g.lineTo(x + 8, y);
      g.lineTo(x, y + 11);
      g.lineTo(x - 8, y);
      g.closePath();
      g.fill();
    }
    // Level pips.
    g.fillStyle = '#f8fafc';
    for (let k = 1; k < level; k++) {
      g.beginPath();
      g.arc(x - 12 + k * 6, y + 12, 2, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
  };

  const drawEnemy = (g: CanvasRenderingContext2D, e: Enemy) => {
    const x = GX + e.x * CELL;
    const y = GY + e.y * CELL;
    const size = { wisp: 9, runner: 7, brute: 12, boss: 16 }[e.kind];
    const wob = ctx.settings.reducedMotion ? 0 : Math.sin(time * 8 + e.id) * 1.2;
    g.fillStyle = e.kind === 'boss' ? 'rgba(244,63,94,0.25)' : 'rgba(167,139,250,0.22)';
    g.beginPath();
    g.arc(x, y, size + 5, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = { wisp: '#1e1b4b', runner: '#134e4a', brute: '#3b0764', boss: '#4c0519' }[e.kind];
    g.beginPath();
    g.arc(x, y + wob * 0.3, size + wob * 0.3, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = e.slow > 0 ? '#7dd3fc' : { wisp: '#a78bfa', runner: '#2dd4bf', brute: '#c084fc', boss: '#fb7185' }[e.kind];
    g.lineWidth = e.slow > 0 ? 2.5 : 1.5;
    g.stroke();
    // Eyes.
    g.fillStyle = '#f8fafc';
    g.fillRect(x - size * 0.4, y - 2, 2.5, 2.5);
    g.fillRect(x + size * 0.4 - 2.5, y - 2, 2.5, 2.5);
    if (e.hp < e.maxHp) {
      const w = size * 2;
      g.fillStyle = 'rgba(0,0,0,0.6)';
      g.fillRect(x - w / 2, y - size - 7, w, 3);
      g.fillStyle = e.hp / e.maxHp > 0.4 ? '#4ade80' : '#f87171';
      g.fillRect(x - w / 2, y - size - 7, (w * Math.max(0, e.hp)) / e.maxHp, 3);
    }
  };

  const button = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill: string, on = true) => {
    g.globalAlpha = on ? 1 : 0.4;
    g.fillStyle = fill;
    roundRectPath(g, x, y, w, h, 10);
    g.fill();
    g.globalAlpha = 1;
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    g.fillStyle = palette.bg;
    g.fillRect(0, 0, W, H);

    // Top bar.
    g.font = '800 16px system-ui, sans-serif';
    g.textAlign = 'left';
    g.textBaseline = 'alphabetic';
    g.fillStyle = palette.text;
    g.fillText(S.wave(s.wave, WAVES), GX, 26);
    g.textAlign = 'right';
    g.fillStyle = palette.amber;
    g.fillText(`◆ ${s.gold}`, W - GX, 26);
    g.fillStyle = '#fb7185';
    g.fillText(`♥ ${s.lives}`, W - GX - 70, 26);

    // Board.
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++) {
        g.fillStyle = (r + c) % 2 ? '#0e1a3a' : '#101e42';
        g.fillRect(GX + c * CELL, GY + r * CELL, CELL, CELL);
        if (s.rocks[r * COLS + c]) {
          g.fillStyle = '#334155';
          roundRectPath(g, GX + c * CELL + 4, GY + r * CELL + 6, CELL - 8, CELL - 11, 9);
          g.fill();
          g.fillStyle = '#475569';
          roundRectPath(g, GX + c * CELL + 8, GY + r * CELL + 8, CELL - 18, 8, 4);
          g.fill();
        }
      }

    // Gate and lantern.
    g.strokeStyle = '#a78bfa';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(cx(ENTRY.c), GY + 6, 13, Math.PI, 0);
    g.stroke();
    const glow = ctx.settings.reducedMotion ? 1 : 1 + Math.sin(time * 3) * 0.08;
    const lg = g.createRadialGradient(cx(EXIT.c), cy(EXIT.r), 2, cx(EXIT.c), cy(EXIT.r), 26 * glow);
    lg.addColorStop(0, 'rgba(253,224,71,0.9)');
    lg.addColorStop(1, 'rgba(253,224,71,0)');
    g.fillStyle = lg;
    g.beginPath();
    g.arc(cx(EXIT.c), cy(EXIT.r), 26 * glow, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#fde047';
    roundRectPath(g, cx(EXIT.c) - 6, cy(EXIT.r) - 9, 12, 18, 4);
    g.fill();

    // The route shadows will take.
    const route = routeFromEntry(s);
    g.strokeStyle = 'rgba(167,139,250,0.35)';
    g.lineWidth = 2;
    g.setLineDash([3, 5]);
    g.lineDashOffset = ctx.settings.reducedMotion ? 0 : -time * 12;
    g.beginPath();
    route.forEach((p, i) => (i ? g.lineTo(cx(p.c), cy(p.r)) : g.moveTo(cx(p.c), cy(p.r))));
    g.stroke();
    g.setLineDash([]);

    // Range of the selected tower, or of the tower about to be placed.
    const selTower = sel ? towerAt(s, sel.c, sel.r) : undefined;
    const ghostAt = pick ? hover : null;
    if (selTower && selTower.kind !== 'prism') {
      const st = towerStats(s, selTower);
      g.fillStyle = 'rgba(45,212,191,0.08)';
      g.strokeStyle = 'rgba(45,212,191,0.5)';
      g.lineWidth = 1.5;
      g.beginPath();
      g.arc(cx(selTower.c), cy(selTower.r), st.range * CELL, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    }

    for (const t of s.towers) drawTower(g, t.kind, cx(t.c), cy(t.r), t.level);

    if (ghostAt && pick && !towerAt(s, ghostAt.c, ghostAt.r)) {
      const ok = !placeProblem(s, ghostAt.c, ghostAt.r) && s.gold >= TOWERS[pick].cost;
      if (TOWERS[pick].range) {
        g.strokeStyle = ok ? 'rgba(45,212,191,0.5)' : 'rgba(248,113,113,0.6)';
        g.lineWidth = 1.5;
        g.beginPath();
        g.arc(cx(ghostAt.c), cy(ghostAt.r), TOWERS[pick].range * CELL, 0, Math.PI * 2);
        g.stroke();
      }
      drawTower(g, pick, cx(ghostAt.c), cy(ghostAt.r), 1, ok ? 0.6 : 0.3);
    }

    for (const e of s.enemies) if (e.y > -0.2) drawEnemy(g, e);

    // Effects.
    for (const f of s.fx) {
      if (f.kind === 'beam') {
        g.strokeStyle = `rgba(94,234,212,${1 - f.age / 0.3})`;
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(GX + f.x1 * CELL, GY + f.y1 * CELL);
        g.lineTo(GX + f.x2 * CELL, GY + f.y2 * CELL);
        g.stroke();
      } else if (f.kind === 'ring') {
        const k = f.age / 0.3;
        g.strokeStyle = f.color === 'pulse' ? `rgba(167,139,250,${1 - k})` : `rgba(125,211,252,${1 - k})`;
        g.lineWidth = 3;
        g.beginPath();
        g.arc(GX + f.x * CELL, GY + f.y * CELL, Math.max(1, f.r * CELL * (0.3 + 0.7 * k)), 0, Math.PI * 2);
        g.stroke();
      } else if (f.kind === 'pop') {
        const k = f.age / 0.45;
        g.fillStyle = `rgba(253,224,71,${1 - k})`;
        for (let i = 0; i < (f.big ? 10 : 6); i++) {
          const a = (i / (f.big ? 10 : 6)) * Math.PI * 2;
          const d = k * (f.big ? 26 : 16);
          g.beginPath();
          g.arc(GX + f.x * CELL + Math.cos(a) * d, GY + f.y * CELL + Math.sin(a) * d, 2.5, 0, Math.PI * 2);
          g.fill();
        }
      } else if (f.kind === 'leak') {
        g.fillStyle = `rgba(244,63,94,${0.25 * (1 - f.age / 0.5)})`;
        g.fillRect(0, 0, W, H);
      }
    }

    // Selection / keyboard cursor.
    if (sel) {
      g.strokeStyle = keyboard ? palette.violet : palette.amber;
      g.lineWidth = 2.5;
      g.strokeRect(GX + sel.c * CELL + 2, GY + sel.r * CELL + 2, CELL - 4, CELL - 4);
    }

    // Bottom panel: tower slots, or upgrade / sell for a selected tower.
    g.textAlign = 'center';
    if (selTower) {
      const up = upgradeCost(selTower);
      button(g, slotX(0), SLOT.y, SLOT.w, SLOT.h, '#1e3a5f', !!up && s.gold >= up);
      button(g, slotX(1), SLOT.y, SLOT.w, SLOT.h, '#3f1d2e');
      g.fillStyle = palette.text;
      g.font = '700 14px system-ui, sans-serif';
      g.fillText(up ? S.upgrade : S.maxLevel, slotX(0) + SLOT.w / 2, SLOT.y + 25);
      g.fillText(S.sell, slotX(1) + SLOT.w / 2, SLOT.y + 25);
      g.font = '600 13px system-ui, sans-serif';
      g.fillStyle = palette.amber;
      if (up) g.fillText(`◆ ${up}`, slotX(0) + SLOT.w / 2, SLOT.y + 44);
      g.fillText(`+◆ ${sellValue(selTower)}`, slotX(1) + SLOT.w / 2, SLOT.y + 44);
      const info = TOWERS[selTower.kind];
      const st = towerStats(s, selTower);
      g.textAlign = 'left';
      g.fillStyle = COLOR[selTower.kind];
      g.font = '800 15px system-ui, sans-serif';
      g.fillText(S.towerLevel(S.towers[selTower.kind]?.name ?? info.name, selTower.level, MAX_LEVEL), slotX(2) + 4, SLOT.y + 22);
      g.fillStyle = palette.muted;
      g.font = '600 12px system-ui, sans-serif';
      g.fillText(
        selTower.kind === 'prism' ? S.boosts : S.stats(Math.round(st.dmg), st.range.toFixed(1)),
        slotX(2) + 4,
        SLOT.y + 42,
      );
    } else {
      TOWER_KINDS.forEach((k, i) => {
        const t = TOWERS[k];
        const afford = s.gold >= t.cost;
        button(g, slotX(i), SLOT.y, SLOT.w, SLOT.h, pick === k ? '#1e3a5f' : palette.panel, afford);
        if (pick === k) {
          g.strokeStyle = COLOR[k];
          g.lineWidth = 2;
          roundRectPath(g, slotX(i), SLOT.y, SLOT.w, SLOT.h, 10);
          g.stroke();
        }
        drawTower(g, k, slotX(i) + 20, SLOT.y + 22, 1, afford ? 1 : 0.4);
        g.textAlign = 'left';
        g.fillStyle = afford ? palette.text : palette.muted;
        g.font = '700 12px system-ui, sans-serif';
        g.fillText(S.towers[k]?.name ?? t.name, slotX(i) + 39, SLOT.y + 20);
        g.fillStyle = palette.amber;
        g.fillText(`◆${t.cost}`, slotX(i) + 39, SLOT.y + 36);
        g.fillStyle = palette.muted;
        g.font = '600 10px system-ui, sans-serif';
        g.textAlign = 'center';
        g.fillText(S.towers[k]?.blurb ?? t.blurb, slotX(i) + SLOT.w / 2, SLOT.y + 52);
      });
    }

    // Start wave / speed.
    const canStart = s.phase === 'build';
    button(g, START.x, ACT.y, START.w, ACT.h, canStart ? '#0f766e' : palette.panel);
    g.textAlign = 'center';
    g.fillStyle = palette.text;
    g.font = '800 15px system-ui, sans-serif';
    if (canStart) {
      g.fillText(S.start(s.wave + 1), START.x + START.w / 2, ACT.y + 21);
      g.font = '600 11px system-ui, sans-serif';
      g.fillStyle = '#ccfbf1';
      g.fillText(describeWave(s.wave + 1, S.enemies ?? undefined), START.x + START.w / 2, ACT.y + 38);
    } else {
      g.fillText(s.phase === 'wave' ? S.incoming(s.wave) : s.phase === 'won' ? S.holds : S.fell, START.x + START.w / 2, ACT.y + 29);
    }
    button(g, SPEED.x, ACT.y, SPEED.w, ACT.h, speed > 1 ? '#7c2d12' : palette.panel);
    g.fillStyle = palette.text;
    g.font = '800 15px system-ui, sans-serif';
    g.fillText(speed > 1 ? '⏩ 2×' : '▶ 1×', SPEED.x + SPEED.w / 2, ACT.y + 29);

    // Toast.
    if (toast.t > 0) {
      g.globalAlpha = Math.min(1, toast.t * 3);
      g.font = '700 14px system-ui, sans-serif';
      const w = g.measureText(toast.text).width + 28;
      g.fillStyle = 'rgba(2,6,23,0.88)';
      roundRectPath(g, (W - w) / 2, GY + 8, w, 30, 15);
      g.fill();
      g.fillStyle = palette.text;
      g.fillText(toast.text, W / 2, GY + 28);
      g.globalAlpha = 1;
    }

    if (s.phase === 'won' || s.phase === 'lost') {
      g.fillStyle = 'rgba(2,6,23,0.6)';
      g.fillRect(GX, GY, CELL * COLS, CELL * ROWS);
      g.fillStyle = s.phase === 'won' ? palette.amber : '#fb7185';
      g.font = '800 28px system-ui, sans-serif';
      g.fillText(s.phase === 'won' ? S.holds : S.fell, W / 2, GY + (CELL * ROWS) / 2);
    }
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    s = fresh();
    sel = null;
    pick = null;
    hover = null;
    speed = 1;
    endT = -1;
    lastLives = s.lives;
    toast = { text: '', t: 0 };
    ctx.onScore(s.score);
    status();
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    // Dev-only hook for scripts and tests; stripped from production builds.
    (window as unknown as { __wardState?: () => WardState }).__wardState = () => s;
  }

  // ---------- actions ----------

  const after = () => {
    ctx.onScore(s.score);
    status();
    if (!loop.running) render();
  };

  const tryBuild = (kind: TowerKind, c: number, r: number) => {
    const problem = placeProblem(s, c, r);
    if (problem) {
      say(S.problems[problem] ?? problem);
      beep(ctx.settings.sound, 160, 60, 'triangle');
      return false;
    }
    if (s.gold < TOWERS[kind].cost) {
      say(S.need(TOWERS[kind].cost));
      beep(ctx.settings.sound, 160, 60, 'triangle');
      return false;
    }
    build(s, kind, c, r);
    beep(ctx.settings.sound, 600, 50, 'square');
    haptic(ctx.settings.vibration, 10);
    after();
    return true;
  };

  const doUpgrade = (c: number, r: number) => {
    const t = towerAt(s, c, r);
    if (!t) return;
    if (!upgradeCost(t)) return say(S.atMax);
    if (!upgrade(s, c, r)) return say(S.need(upgradeCost(t)));
    beep(ctx.settings.sound, 760, 80, 'triangle');
    after();
  };

  const doSell = (c: number, r: number) => {
    if (!sell(s, c, r)) return;
    beep(ctx.settings.sound, 330, 80, 'triangle');
    sel = null;
    after();
  };

  const primary = () => {
    if (s.phase === 'build') {
      startWave(s);
      sel = null;
      pick = null;
      beep(ctx.settings.sound, 440, 90, 'triangle');
      after();
    } else if (s.phase === 'wave') speed = speed > 1 ? 1 : 2;
  };

  const cellAt = (x: number, y: number) => {
    const c = Math.floor((x - GX) / CELL);
    const r = Math.floor((y - GY) / CELL);
    return c >= 0 && c < COLS && r >= 0 && r < ROWS ? { c, r } : null;
  };

  const tapSlot = (i: number) => {
    const selTower = sel ? towerAt(s, sel.c, sel.r) : undefined;
    if (selTower && sel) {
      if (i === 0) doUpgrade(sel.c, sel.r);
      else if (i === 1) doSell(sel.c, sel.r);
      else sel = null;
      return;
    }
    const kind = TOWER_KINDS[i]!;
    if (sel) {
      if (tryBuild(kind, sel.c, sel.r)) sel = null;
      return;
    }
    pick = pick === kind ? null : kind;
    if (pick) say(S.tapToBuild(S.towers[pick]?.name ?? TOWERS[pick].name));
  };

  return {
    start: () => loop.start(),
    pause: () => loop.stop(),
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(action: InputAction) {
      if (s.phase === 'won' || s.phase === 'lost') return;
      if (action.type === 'pointer') {
        const { x, y } = action;
        if (action.phase === 'move') {
          hover = cellAt(x, y);
          return;
        }
        if (action.phase !== 'down') return;
        keyboard = false;
        if (y >= ACT.y && y <= ACT.y + ACT.h) {
          if (x >= START.x && x <= START.x + START.w && s.phase === 'build') primary();
          else if (x >= SPEED.x && x <= SPEED.x + SPEED.w) speed = speed > 1 ? 1 : 2;
          return;
        }
        if (y >= SLOT.y && y <= SLOT.y + SLOT.h) {
          const i = Math.floor((x - GX) / (SLOT.w + SLOT.gap));
          if (i >= 0 && i < 4) tapSlot(i);
          return;
        }
        const p = cellAt(x, y);
        if (!p) {
          sel = null;
          pick = null;
          return;
        }
        hover = p;
        if (towerAt(s, p.c, p.r)) {
          sel = sel && sel.c === p.c && sel.r === p.r ? null : p;
          pick = null;
        } else if (pick) {
          tryBuild(pick, p.c, p.r);
          if (s.gold < TOWERS[pick].cost) pick = null;
          sel = null;
        } else sel = sel && sel.c === p.c && sel.r === p.r ? null : p;
        return;
      }
      if (action.type === 'direction' && action.pressed) {
        keyboard = true;
        pick = null;
        const cur = sel ?? { c: ENTRY.c, r: Math.floor(ROWS / 2) };
        const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[action.dir];
        sel = { c: (cur.c + d[0]! + COLS) % COLS, r: (cur.r + d[1]! + ROWS) % ROWS };
        return;
      }
      if (action.type === 'primary') return primary();
      if (action.type === 'digit') {
        if (!sel) return;
        if (action.value >= 1 && action.value <= 4) {
          if (!towerAt(s, sel.c, sel.r)) tryBuild(TOWER_KINDS[action.value - 1]!, sel.c, sel.r);
        } else if (action.value === 5) doUpgrade(sel.c, sel.r);
        else if (action.value === 0) doSell(sel.c, sel.r);
      }
    },
    dispose: () => loop.stop(),
  };
}
