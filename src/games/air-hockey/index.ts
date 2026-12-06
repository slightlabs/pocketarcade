import type { Direction, Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { palette, prepareContext } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { createRng } from '../shared/math';
import { toOpponent } from '../shared/opponent';
import { CPU_SPEED, GOAL_W, H, HUMAN_SPEED, MALLET_R, PUCK_R, TO_WIN, W, cpuTarget, newTable, pointsFor, setTarget, step, winner, type Table } from './logic';
import { STRINGS } from './strings';

export { W, H };
const COLOR = ['#fb7185', '#2dd4bf'] as const;
const GLOW = ['rgba(251,113,133,0.35)', 'rgba(45,212,191,0.35)'] as const;
/** Keep the mallet a little beyond the finger so it stays visible. */
const FINGER_OFFSET = 18;

export default function createAirHockey(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const rng = createRng();
  let opp = toOpponent(ctx.variant());
  let t: Table = newTable();
  /** Which mallet each finger drives. */
  const fingers = new Map<number, 0 | 1>();
  const held = new Set<Direction>();
  let msg = '';
  let msgT = 0;
  let msgSide: 0 | 1 | null = null;
  let endT = -1;
  let score = 0;
  let trail: { x: number; y: number }[] = [];
  let lastHitSound = 0;
  let clock = 0;

  const status = () => ctx.onStatus?.(S.status(TO_WIN));

  const update = (dt: number) => {
    clock += dt;
    if (msgT > 0) msgT -= dt;
    if (endT >= 0) {
      endT += dt;
      if (endT > 2.2) {
        endT = -1;
        loop.stop();
        render();
        const w = winner(t);
        ctx.onShareText?.(S.share(t.score[0], t.score[1], opp.vsCpu, w === 0));
        ctx.onGameOver(score);
      }
      return;
    }
    if (held.size) {
      const m = t.mallets[0];
      const dx = (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0);
      const dy = (held.has('down') ? 1 : 0) - (held.has('up') ? 1 : 0);
      setTarget(t, 0, m.x + dx * 60, m.y + dy * 60);
    }
    if (opp.vsCpu) {
      const c = cpuTarget(t, opp.level, rng);
      setTarget(t, 1, c.x, c.y);
    }
    const ev = step(t, dt, [HUMAN_SPEED, opp.vsCpu ? CPU_SPEED[opp.level] : HUMAN_SPEED]);
    const speed = Math.hypot(t.puck.vx, t.puck.vy);
    if (ev.hit && clock - lastHitSound > 0.06) {
      lastHitSound = clock;
      beep(ctx.settings.sound, 300 + Math.min(500, speed * 0.5), 30, 'square', 0.03);
      if (speed > 500) haptic(ctx.settings.vibration, 12);
    } else if (ev.rail && speed > 120 && clock - lastHitSound > 0.06) {
      lastHitSound = clock;
      beep(ctx.settings.sound, 200, 20, 'triangle', 0.02);
    }
    if (ev.faceoff) {
      msg = S.faceoff;
      msgT = 1;
      msgSide = null;
    }
    if (ev.goal !== null) {
      trail = [];
      const mine = !opp.vsCpu || ev.goal === 0;
      beep(ctx.settings.sound, mine ? 880 : 200, 220, mine ? 'triangle' : 'sawtooth', 0.045);
      haptic(ctx.settings.vibration, mine ? [20, 30, 20] : 60);
      if (opp.vsCpu) {
        score = pointsFor(t, false, opp.level);
        ctx.onScore(score);
      }
      const w = winner(t);
      msgSide = ev.goal;
      if (w !== null) {
        msg = opp.vsCpu ? (w === 0 ? S.youWin : S.cpuWins) : S.sideWins(w);
        msgT = 99;
        if (opp.vsCpu) {
          score = pointsFor(t, w === 0, opp.level);
          ctx.onScore(score);
        }
        endT = 0;
      } else {
        msg = opp.vsCpu ? (ev.goal === 0 ? S.youScore : S.cpuScores) : S.goal;
        msgT = 1.1;
      }
    }
    if (!ctx.settings.reducedMotion && t.pause <= 0) {
      trail.push({ x: t.puck.x, y: t.puck.y });
      if (trail.length > 8) trail.shift();
    }
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    // Rink.
    g.fillStyle = '#0a1f3d';
    g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(125,211,252,0.35)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, H / 2);
    g.lineTo(W, H / 2);
    g.stroke();
    g.beginPath();
    g.arc(W / 2, H / 2, 54, 0, Math.PI * 2);
    g.stroke();
    for (const top of [true, false]) {
      // Crease and goal mouth.
      g.strokeStyle = top ? 'rgba(45,212,191,0.35)' : 'rgba(251,113,133,0.35)';
      g.beginPath();
      g.arc(W / 2, top ? 0 : H, GOAL_W / 2 + 18, top ? 0 : Math.PI, top ? Math.PI : 2 * Math.PI);
      g.stroke();
      g.fillStyle = '#020617';
      g.fillRect(W / 2 - GOAL_W / 2, top ? 0 : H - 6, GOAL_W, 6);
    }
    g.strokeStyle = 'rgba(148,163,184,0.5)';
    g.lineWidth = 4;
    g.strokeRect(2, 2, W - 4, H - 4);
    // Score beside the centre line.
    g.font = '800 30px ui-monospace, Menlo, monospace';
    g.textAlign = 'right';
    g.textBaseline = 'middle';
    g.fillStyle = COLOR[1];
    g.save();
    g.translate(W - 16, H / 2 - 30);
    if (!opp.vsCpu) g.rotate(Math.PI);
    g.textAlign = opp.vsCpu ? 'right' : 'left';
    g.fillText(String(t.score[1]), 0, 0);
    g.restore();
    g.fillStyle = COLOR[0];
    g.fillText(String(t.score[0]), W - 16, H / 2 + 30);
    g.textBaseline = 'alphabetic';

    // Puck trail, puck and mallets.
    trail.forEach((p, k) => {
      g.fillStyle = `rgba(226,232,240,${(k / trail.length) * 0.18})`;
      g.beginPath();
      g.arc(p.x, p.y, PUCK_R * (0.5 + (k / trail.length) * 0.5), 0, Math.PI * 2);
      g.fill();
    });
    const p = t.puck;
    g.fillStyle = 'rgba(0,0,0,0.4)';
    g.beginPath();
    g.arc(p.x, p.y + 3, PUCK_R, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = t.pause > 0 && Math.floor(clock * 6) % 2 ? '#94a3b8' : '#e2e8f0';
    g.beginPath();
    g.arc(p.x, p.y, PUCK_R, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#475569';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(p.x, p.y, PUCK_R * 0.6, 0, Math.PI * 2);
    g.stroke();
    for (const side of [0, 1] as const) {
      const m = t.mallets[side];
      g.fillStyle = GLOW[side];
      g.beginPath();
      g.arc(m.x, m.y, MALLET_R + 6, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = COLOR[side];
      g.beginPath();
      g.arc(m.x, m.y, MALLET_R, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = 'rgba(255,255,255,0.35)';
      g.beginPath();
      g.arc(m.x, m.y, MALLET_R * 0.45, 0, Math.PI * 2);
      g.fill();
    }

    // Messages: upright for the bottom player, and flipped for the top one in 2P.
    if (msgT > 0) {
      g.font = '800 26px system-ui, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      const say = (y: number, flip: boolean) => {
        g.save();
        g.translate(W / 2, y);
        if (flip) g.rotate(Math.PI);
        g.fillStyle = 'rgba(2,6,23,0.7)';
        const w = g.measureText(msg).width + 30;
        g.fillRect(-w / 2, -22, w, 44);
        g.fillStyle = msgSide === null ? palette.amber : COLOR[msgSide];
        g.fillText(msg, 0, 1);
        g.restore();
      };
      say(H / 2 + 110, false);
      if (!opp.vsCpu) say(H / 2 - 110, true);
      g.textBaseline = 'alphabetic';
    }
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    opp = toOpponent(ctx.variant());
    t = newTable();
    t.pause = 0.8;
    fingers.clear();
    held.clear();
    trail = [];
    msg = '';
    msgT = 0;
    endT = -1;
    score = 0;
    ctx.onScore(0);
    status();
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    (window as unknown as { __hockey?: () => Table }).__hockey = () => t;
  }

  return {
    start: () => loop.start(),
    pause() {
      fingers.clear();
      held.clear();
      loop.stop();
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (a.type === 'pointer') {
        const id = a.id ?? -1;
        if (a.phase === 'up') {
          fingers.delete(id);
          return;
        }
        let side = fingers.get(id);
        if (side === undefined) {
          // A new finger (or a hovering mouse) takes the mallet on its half.
          side = opp.vsCpu || a.y > H / 2 ? 0 : 1;
          if (a.phase === 'down') fingers.set(id, side);
        }
        setTarget(t, side, a.x, side === 0 ? a.y - FINGER_OFFSET : a.y + FINGER_OFFSET);
      } else if (a.type === 'direction') {
        if (a.pressed) held.add(a.dir);
        else held.delete(a.dir);
      }
    },
    dispose: () => loop.stop(),
  };
}
