import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { palette, prepareContext, roundRectPath } from '../shared/canvas';
import { createRng } from '../shared/math';
import { beep, haptic } from '../shared/sound';
import { toDifficulty } from '../shared/difficulty';
import {
  apply,
  BATTLES,
  battleScore,
  COLS,
  cpuAction,
  createBattle,
  goalRow,
  legalActions,
  moves,
  ROWS,
  TURN_LIMIT,
  unitAt,
  UNITS,
  type Action,
  type EmberState,
  type Kind,
  type Unit,
} from './logic';

export const W = 360;
export const H = 640;
const CELL = 64;
const GX = (W - CELL * COLS) / 2;
const GY = 58;
const BOARD_BOTTOM = GY + CELL * ROWS;
const BTN = { y: H - 58, h: 46 };
const BACK = { x: GX, w: 100 };
const MAIN = { x: GX + 110, w: CELL * COLS - 110 };

const SIDE = [
  { fill: '#0f766e', ring: '#2dd4bf' },
  { fill: '#9a3412', ring: '#fb923c' },
];

type Fx =
  | { kind: 'arrow'; x1: number; y1: number; x2: number; y2: number; t: number }
  | { kind: 'hit'; x: number; y: number; t: number }
  | { kind: 'burst'; x: number; y: number; t: number };

const ABILITY: Record<Kind, string> = {
  guard: 'Tough. Strikes an adjacent enemy.',
  archer: 'Shoots 2–3 squares in a line.',
  runner: 'Moves 2 squares. Strikes adjacent.',
  spark: 'Moves diagonally too. Bursts: 2 damage all around.',
};

const centre = (c: number, r: number) => ({ x: GX + c * CELL + CELL / 2, y: GY + r * CELL + CELL / 2 });

export default function createEmberFront(ctx: GameContext): Game {
  const rng = createRng();
  const difficulty = () => toDifficulty(ctx.variant());
  let s: EmberState = createBattle(rng, 1, difficulty());
  /** Your selected unit, and where it has moved to before choosing an attack. */
  let sel: Unit | null = null;
  let pending: { c: number; r: number } | null = null;
  let inspect: Unit | null = null;
  let cursor = { c: 2, r: ROWS - 2 };
  let keyboard = false;
  let display = new Map<number, { x: number; y: number }>();
  let fx: Fx[] = [];
  let cpuWait = -1;
  let phase: 'play' | 'won' | 'lost' | 'campaign' = 'play';
  let endT = -1;
  let time = 0;

  const status = () =>
    ctx.onStatus?.(`Battle ${s.battle}/${BATTLES} · ${s.turn === 0 ? 'Your turn' : 'Computer’s turn'} · Turn ${Math.floor(s.plies / 2) + 1}`);

  const syncDisplay = (snap = false) => {
    const next = new Map<number, { x: number; y: number }>();
    for (const u of s.units) {
      const p = centre(u.c, u.r);
      next.set(u.id, snap || !display.has(u.id) ? p : display.get(u.id)!);
    }
    display = next;
  };

  const actionFx = (a: Action, actor: Unit) => {
    const from = centre(a.to.c, a.to.r);
    if (a.burst) {
      fx.push({ kind: 'burst', ...from, t: 0 });
      beep(ctx.settings.sound, 120, 260, 'sawtooth');
      haptic(ctx.settings.vibration, [30, 20, 50]);
    } else if (a.attack) {
      const to = centre(a.attack.c, a.attack.r);
      if (actor.kind === 'archer') fx.push({ kind: 'arrow', x1: from.x, y1: from.y, x2: to.x, y2: to.y, t: 0 });
      fx.push({ kind: 'hit', ...to, t: actor.kind === 'archer' ? -0.15 : 0 });
      beep(ctx.settings.sound, actor.side === 0 ? 420 : 260, 90, 'square');
      haptic(ctx.settings.vibration, 15);
    } else beep(ctx.settings.sound, 520, 30, 'triangle');
  };

  const commit = (a: Action) => {
    const actor = s.units.find((u) => u.id === a.unit)!;
    const snapshot = { ...actor };
    apply(s, a);
    actionFx(a, snapshot);
    syncDisplay();
    sel = null;
    pending = null;
    inspect = null;
    if (s.winner !== null) return finishBattle();
    if (s.turn === 1) cpuWait = 0.55;
    status();
  };

  const finishBattle = () => {
    if (s.winner === 0) {
      s.score += battleScore(s);
      ctx.onScore(s.score);
      beep(ctx.settings.sound, 880, 300, 'triangle');
      haptic(ctx.settings.vibration, [30, 40, 30, 40, 60]);
      phase = s.battle >= BATTLES ? 'campaign' : 'won';
    } else {
      beep(ctx.settings.sound, 140, 400, 'triangle');
      haptic(ctx.settings.vibration, 120);
      phase = 'lost';
    }
    if (phase !== 'won') {
      ctx.onShareText?.(
        phase === 'campaign'
          ? `PocketArcade Ember Front · won all ${BATTLES} battles · ${s.score} points`
          : `PocketArcade Ember Front · fell in battle ${s.battle} of ${BATTLES} · ${s.score} points`,
      );
      endT = 0;
    }
    status();
  };

  const nextBattle = () => {
    if (phase !== 'won') return;
    s = createBattle(rng, s.battle + 1, difficulty(), s.score);
    phase = 'play';
    syncDisplay(true);
    fx = [];
    status();
    beep(ctx.settings.sound, 660, 120, 'triangle');
  };

  const update = (dt: number) => {
    time += dt;
    for (const u of s.units) {
      const d = display.get(u.id);
      const p = centre(u.c, u.r);
      if (!d) display.set(u.id, p);
      else {
        const k = Math.min(1, dt * 14);
        d.x += (p.x - d.x) * k;
        d.y += (p.y - d.y) * k;
      }
    }
    for (const f of fx) f.t += dt;
    fx = fx.filter((f) => f.t < 0.45);
    if (cpuWait >= 0 && phase === 'play') {
      cpuWait -= dt;
      if (cpuWait < 0) {
        const a = cpuAction(s, rng);
        if (a) commit(a);
        else {
          s.turn = 0;
          status();
        }
      }
    }
    if (endT >= 0) {
      endT += dt;
      if (endT > 1.8) {
        endT = -1;
        loop.stop();
        render();
        ctx.onGameOver(s.score);
      }
    }
  };

  // ---------- drawing ----------

  const drawUnit = (g: CanvasRenderingContext2D, u: Unit, x: number, y: number, highlight: boolean) => {
    const col = SIDE[u.side]!;
    g.fillStyle = 'rgba(0,0,0,0.35)';
    g.beginPath();
    g.ellipse(x, y + 20, 20, 6, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = col.fill;
    g.strokeStyle = highlight ? palette.amber : col.ring;
    g.lineWidth = highlight ? 4 : 2.5;
    g.beginPath();
    g.arc(x, y, 22, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    // Emblem.
    g.strokeStyle = '#f8fafc';
    g.fillStyle = '#f8fafc';
    g.lineWidth = 2.5;
    g.beginPath();
    if (u.kind === 'guard') {
      g.moveTo(x - 9, y - 10);
      g.lineTo(x + 9, y - 10);
      g.lineTo(x + 9, y);
      g.quadraticCurveTo(x + 9, y + 9, x, y + 12);
      g.quadraticCurveTo(x - 9, y + 9, x - 9, y);
      g.closePath();
      g.stroke();
    } else if (u.kind === 'archer') {
      g.arc(x - 4, y, 11, -Math.PI / 2.4, Math.PI / 2.4);
      g.moveTo(x - 4 + 11 * Math.cos(Math.PI / 2.4), y - 11 * Math.sin(Math.PI / 2.4));
      g.lineTo(x - 4 + 11 * Math.cos(Math.PI / 2.4), y + 11 * Math.sin(Math.PI / 2.4));
      g.moveTo(x - 6, y);
      g.lineTo(x + 11, y);
      g.stroke();
    } else if (u.kind === 'runner') {
      const dir = u.side === 0 ? -1 : 1;
      for (const k of [-5, 4]) {
        g.moveTo(x - 9, y + k * dir + 5 * -dir);
        g.lineTo(x, y + k * dir);
        g.lineTo(x + 9, y + k * dir + 5 * -dir);
      }
      g.stroke();
    } else {
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4 + time * (ctx.settings.reducedMotion ? 0 : 1.5);
        const r = k % 2 ? 6 : 12;
        if (k) g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
        else g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
      }
      g.closePath();
      g.fill();
    }
    // Health pips.
    const max = UNITS[u.kind].hp;
    for (let k = 0; k < max; k++) {
      g.fillStyle = k < u.hp ? '#f8fafc' : 'rgba(248,250,252,0.25)';
      g.beginPath();
      g.arc(x - (max - 1) * 4.5 + k * 9, y + 28, 3, 0, Math.PI * 2);
      g.fill();
    }
  };

  const button = (g: CanvasRenderingContext2D, x: number, w: number, label: string, fill: string, on = true) => {
    g.globalAlpha = on ? 1 : 0.4;
    g.fillStyle = fill;
    roundRectPath(g, x, BTN.y, w, BTN.h, 12);
    g.fill();
    g.fillStyle = palette.text;
    g.font = '800 15px system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText(label, x + w / 2, BTN.y + 29);
    g.globalAlpha = 1;
  };

  /** What the selected unit can do from its (pending) square. */
  const options = () => {
    if (!sel) return { move: [] as { c: number; r: number }[], hit: [] as { c: number; r: number }[], burst: false };
    const at = pending ?? { c: sel.c, r: sel.r };
    const acts = legalActions(s).filter((a) => a.unit === sel!.id);
    const here = acts.filter((a) => a.to.c === at.c && a.to.r === at.r);
    return {
      move: pending ? [] : moves(s, sel).filter((p) => p.c !== sel!.c || p.r !== sel!.r),
      hit: here.filter((a) => a.attack).map((a) => a.attack!),
      burst: here.some((a) => a.burst),
    };
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    g.fillStyle = palette.bg;
    g.fillRect(0, 0, W, H);

    g.textBaseline = 'alphabetic';
    g.font = '800 17px system-ui, sans-serif';
    g.textAlign = 'left';
    g.fillStyle = palette.text;
    g.fillText(`Battle ${s.battle}/${BATTLES}`, GX, 28);
    g.textAlign = 'right';
    g.fillStyle = palette.amber;
    g.fillText(`${s.score}`, W - GX, 28);
    g.font = '600 13px system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillStyle = s.turn === 0 ? '#5eead4' : '#fdba74';
    const turnText =
      phase !== 'play' ? '' : s.turn === 0 ? `Your turn · ${Math.max(0, TURN_LIMIT - s.plies)} moves left` : 'The computer is thinking…';
    g.fillText(turnText, W / 2, 48);

    // Field.
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++) {
        const x = GX + c * CELL;
        const y = GY + r * CELL;
        g.fillStyle = (r + c) % 2 ? '#1c1917' : '#231d1a';
        g.fillRect(x, y, CELL, CELL);
        if (r === goalRow(0)) {
          g.fillStyle = 'rgba(251,146,60,0.08)';
          g.fillRect(x, y, CELL, CELL);
        } else if (r === goalRow(1)) {
          g.fillStyle = 'rgba(45,212,191,0.08)';
          g.fillRect(x, y, CELL, CELL);
        }
        if (s.rocks[r * COLS + c]) {
          g.fillStyle = '#44403c';
          roundRectPath(g, x + 8, y + 10, CELL - 16, CELL - 18, 12);
          g.fill();
          g.fillStyle = '#57534e';
          roundRectPath(g, x + 14, y + 13, CELL - 30, 9, 5);
          g.fill();
        }
      }
    g.font = '700 10px system-ui, sans-serif';
    g.fillStyle = 'rgba(253,186,116,0.7)';
    g.textAlign = 'left';
    g.fillText('ENEMY LINE', GX + 4, GY + 12);
    g.fillStyle = 'rgba(94,234,212,0.7)';
    g.fillText('YOUR LINE', GX + 4, BOARD_BOTTOM - 4);

    const opt = options();
    for (const p of opt.move) {
      const { x, y } = centre(p.c, p.r);
      g.fillStyle = 'rgba(45,212,191,0.35)';
      g.beginPath();
      g.arc(x, y, 9, 0, Math.PI * 2);
      g.fill();
    }
    if (pending && sel) {
      const { x, y } = centre(pending.c, pending.r);
      g.strokeStyle = 'rgba(45,212,191,0.6)';
      g.lineWidth = 2;
      g.setLineDash([4, 4]);
      g.beginPath();
      g.arc(x, y, 26, 0, Math.PI * 2);
      g.stroke();
      g.setLineDash([]);
    }
    for (const p of opt.hit) {
      const { x, y } = centre(p.c, p.r);
      g.strokeStyle = '#f87171';
      g.lineWidth = 3;
      g.beginPath();
      g.arc(x, y, 28 + (ctx.settings.reducedMotion ? 0 : Math.sin(time * 6) * 2), 0, Math.PI * 2);
      g.stroke();
    }
    if (opt.burst && sel) {
      const at = pending ?? sel;
      g.fillStyle = 'rgba(251,191,36,0.12)';
      g.fillRect(GX + (at.c - 1) * CELL, GY + (at.r - 1) * CELL, CELL * 3, CELL * 3);
    }

    for (const u of s.units) {
      const d = sel === u && pending ? centre(pending.c, pending.r) : (display.get(u.id) ?? centre(u.c, u.r));
      drawUnit(g, u, d.x, d.y, sel === u || inspect === u);
    }

    for (const f of fx) {
      if (f.t < 0) continue;
      const k = f.t / 0.45;
      if (f.kind === 'arrow') {
        const m = Math.min(1, f.t / 0.15);
        g.strokeStyle = '#fde68a';
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(f.x1 + (f.x2 - f.x1) * Math.max(0, m - 0.3), f.y1 + (f.y2 - f.y1) * Math.max(0, m - 0.3));
        g.lineTo(f.x1 + (f.x2 - f.x1) * m, f.y1 + (f.y2 - f.y1) * m);
        g.stroke();
      } else if (f.kind === 'hit') {
        g.strokeStyle = `rgba(248,113,113,${1 - k})`;
        g.lineWidth = 4;
        g.beginPath();
        g.arc(f.x, f.y, 18 + k * 18, 0, Math.PI * 2);
        g.stroke();
      } else {
        g.fillStyle = `rgba(251,191,36,${0.6 * (1 - k)})`;
        g.beginPath();
        g.arc(f.x, f.y, 20 + k * 80, 0, Math.PI * 2);
        g.fill();
      }
    }

    if (keyboard && phase === 'play') {
      g.strokeStyle = palette.violet;
      g.lineWidth = 3;
      g.strokeRect(GX + cursor.c * CELL + 3, GY + cursor.r * CELL + 3, CELL - 6, CELL - 6);
    }

    // Info panel.
    const info = sel ?? inspect;
    g.textAlign = 'left';
    if (phase === 'play' && info) {
      g.fillStyle = SIDE[info.side]!.ring;
      g.font = '800 16px system-ui, sans-serif';
      g.fillText(`${info.side === 0 ? '' : 'Enemy '}${UNITS[info.kind].name} · ${info.hp}/${UNITS[info.kind].hp} HP`, GX, BOARD_BOTTOM + 26);
      g.fillStyle = palette.muted;
      g.font = '500 13px system-ui, sans-serif';
      g.fillText(ABILITY[info.kind], GX, BOARD_BOTTOM + 46);
    } else if (phase === 'play') {
      g.fillStyle = palette.muted;
      g.font = '500 13px system-ui, sans-serif';
      g.fillText(s.turn === 0 ? 'Tap one of your units to move it, then attack.' : 'Watch the computer’s move…', GX, BOARD_BOTTOM + 26);
      g.fillText('Reach the enemy line, or defeat every enemy.', GX, BOARD_BOTTOM + 46);
    }

    if (phase === 'play') {
      button(g, BACK.x, BACK.w, '↶ Back', palette.panel, !!sel);
      const label = opt.burst ? '✷ Burst' : pending ? 'End turn' : sel ? 'Stay & end turn' : 'Select a unit';
      button(g, MAIN.x, MAIN.w, label, opt.burst ? '#b45309' : '#0f766e', !!sel && s.turn === 0);
    }

    if (phase !== 'play') {
      g.fillStyle = 'rgba(2,6,23,0.72)';
      g.fillRect(0, GY, W, CELL * ROWS);
      g.textAlign = 'center';
      g.fillStyle = phase === 'lost' ? '#fb7185' : palette.amber;
      g.font = '800 28px system-ui, sans-serif';
      const title = phase === 'won' ? `Battle ${s.battle} won!` : phase === 'campaign' ? 'Campaign won!' : 'Defeat';
      g.fillText(title, W / 2, GY + 170);
      g.fillStyle = palette.text;
      g.font = '600 15px system-ui, sans-serif';
      const why = s.reason === 'breakthrough' ? 'Broke through the line' : s.reason === 'rout' ? 'Every enemy defeated' : 'Time ran out: the stronger army wins';
      g.fillText(phase === 'lost' ? (s.reason === 'breakthrough' ? 'The enemy broke through' : s.reason === 'rout' ? 'Your army was defeated' : why) : why, W / 2, GY + 204);
      if (phase === 'won') {
        g.fillText(`+${battleScore(s)} points`, W / 2, GY + 230);
        button(g, GX + 40, CELL * COLS - 80, `Battle ${s.battle + 1} ›`, '#0f766e');
      }
    }
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    s = createBattle(rng, 1, difficulty());
    sel = null;
    pending = null;
    inspect = null;
    phase = 'play';
    cpuWait = -1;
    endT = -1;
    fx = [];
    syncDisplay(true);
    ctx.onScore(0);
    status();
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    // Dev-only hook for scripts and tests; stripped from production builds.
    (window as unknown as { __emberState?: () => EmberState }).__emberState = () => s;
  }

  // ---------- input ----------

  const back = () => {
    if (pending) pending = null;
    else sel = null;
  };

  const mainButton = () => {
    if (!sel || s.turn !== 0) return;
    const at = pending ?? { c: sel.c, r: sel.r };
    const acts = legalActions(s).filter((a) => a.unit === sel!.id && a.to.c === at.c && a.to.r === at.r);
    const burst = acts.find((a) => a.burst);
    if (burst) return commit(burst);
    const plain = acts.find((a) => !a.attack && !a.burst);
    // Staying put without attacking is allowed as a pass.
    commit(plain ?? { unit: sel.id, to: at, attack: null, burst: false });
  };

  const tapCell = (c: number, r: number) => {
    if (phase === 'won') return nextBattle();
    if (phase !== 'play' || s.turn !== 0 || cpuWait >= 0) return;
    const u = unitAt(s, c, r);
    if (sel) {
      const at = pending ?? { c: sel.c, r: sel.r };
      const attack = legalActions(s).find(
        (a) => a.unit === sel!.id && a.to.c === at.c && a.to.r === at.r && a.attack && a.attack.c === c && a.attack.r === r,
      );
      if (attack) return commit(attack);
      if (!pending && moves(s, sel).some((p) => p.c === c && p.r === r && (p.c !== sel!.c || p.r !== sel!.r))) {
        pending = { c, r };
        const o = options();
        // Nothing to attack from there: the move is the whole turn.
        if (!o.hit.length && !o.burst) mainButton();
        else beep(ctx.settings.sound, 520, 30, 'triangle');
        return;
      }
      if (u === sel && !pending) {
        sel = null;
        return;
      }
    }
    if (u && u.side === 0 && !pending) {
      sel = u;
      inspect = null;
      beep(ctx.settings.sound, 600, 25, 'square');
    } else if (u && u.side === 1) inspect = inspect === u ? null : u;
    else if (!pending) sel = null;
  };

  return {
    start: () => loop.start(),
    pause: () => loop.stop(),
    resume: () => loop.start(),
    reset,
    resize: () => {
      syncDisplay(true);
      render();
    },
    handleInput(action: InputAction) {
      if (endT >= 0) return;
      if (action.type === 'pointer') {
        if (action.phase !== 'down') return;
        keyboard = false;
        const { x, y } = action;
        if (y >= BTN.y && y <= BTN.y + BTN.h) {
          if (phase === 'won') return nextBattle();
          if (x <= BACK.x + BACK.w) back();
          else mainButton();
          return;
        }
        const c = Math.floor((x - GX) / CELL);
        const r = Math.floor((y - GY) / CELL);
        if (c >= 0 && c < COLS && r >= 0 && r < ROWS) tapCell(c, r);
        return;
      }
      if (action.type === 'direction' && action.pressed) {
        keyboard = true;
        const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[action.dir];
        cursor = { c: (cursor.c + d[0]! + COLS) % COLS, r: (cursor.r + d[1]! + ROWS) % ROWS };
        return;
      }
      if (action.type === 'primary') {
        if (phase === 'won') return nextBattle();
        keyboard = true;
        return tapCell(cursor.c, cursor.r);
      }
      if (action.type === 'digit') {
        if (action.value === 0) back();
        else if (action.value === 5) mainButton();
      }
    },
    dispose: () => loop.stop(),
  };
}
