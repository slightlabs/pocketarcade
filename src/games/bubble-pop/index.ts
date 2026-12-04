import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { palette, prepareContext } from '../shared/canvas';
import { createRng } from '../shared/math';
import { beep, haptic } from '../shared/sound';
import { toDifficulty } from '../shared/difficulty';
import {
  aimAt,
  cellX,
  cellY,
  ceilingY,
  clampAngle,
  createBubbleState,
  DEATH_Y,
  fire,
  H,
  R,
  SHOOTER,
  stepBubble,
  swap,
  tracePath,
  TUNING,
  W,
  type BubbleState,
} from './logic';
import { pickStrings } from '../shared/i18n';
import { STRINGS } from './strings';

export { W, H };

const NEXT = { x: SHOOTER.x + 70, y: SHOOTER.y + 22 };
const BUBBLES = [
  { fill: '#f87171', dark: '#b91c1c' },
  { fill: '#fbbf24', dark: '#b45309' },
  { fill: '#4ade80', dark: '#15803d' },
  { fill: '#60a5fa', dark: '#1d4ed8' },
  { fill: '#c084fc', dark: '#7e22ce' },
  { fill: '#2dd4bf', dark: '#0f766e' },
];

/** A small symbol per colour so colours can be told apart without colour. */
function symbol(g: CanvasRenderingContext2D, kind: number, x: number, y: number, r: number): void {
  g.fillStyle = 'rgba(15,23,42,0.45)';
  g.beginPath();
  if (kind === 1) g.arc(x, y, r, 0, Math.PI * 2);
  else if (kind === 2) {
    g.moveTo(x, y - r * 1.2);
    g.lineTo(x + r * 1.1, y + r * 0.8);
    g.lineTo(x - r * 1.1, y + r * 0.8);
  } else if (kind === 3) g.rect(x - r * 0.85, y - r * 0.85, r * 1.7, r * 1.7);
  else if (kind === 4) {
    g.moveTo(x, y - r * 1.2);
    g.lineTo(x + r * 1.1, y);
    g.lineTo(x, y + r * 1.2);
    g.lineTo(x - r * 1.1, y);
  } else if (kind === 5) {
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 ? r * 0.5 : r * 1.25;
      g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
  } else {
    g.rect(x - r * 1.1, y - r * 0.35, r * 2.2, r * 0.7);
    g.rect(x - r * 0.35, y - r * 1.1, r * 0.7, r * 2.2);
  }
  g.closePath();
  g.fill();
}

function drawBubble(g: CanvasRenderingContext2D, color: number, x: number, y: number, scale = 1, alpha = 1): void {
  const b = BUBBLES[color - 1]!;
  const r = (R - 1) * scale;
  g.globalAlpha = alpha;
  const grad = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.25, b.fill);
  grad.addColorStop(1, b.dark);
  g.fillStyle = grad;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
  symbol(g, color, x, y + 1, r * 0.28);
  g.globalAlpha = 1;
}

export default function createBubblePop(ctx: GameContext): Game {
  const S = pickStrings(STRINGS, ctx.locale());
  const rng = createRng();
  let s: BubbleState = createBubbleState(rng, toDifficulty(ctx.variant()));
  let aiming = false;
  let turn = 0;
  let popups: { text: string; x: number; y: number; t: number }[] = [];
  let shake = 0;
  let endT = -1;

  const status = () => {
    const left = TUNING[s.difficulty].misses - s.misses;
    ctx.onStatus?.(S.status(s.level, left));
  };

  const update = (dt: number) => {
    if (turn) s.angle = clampAngle(s.angle - turn * dt * 1.6);
    const before = s.score;
    const events = stepBubble(s, dt);
    const sound = ctx.settings.sound;
    for (const e of events) {
      if (e === 'bounce') beep(sound, 600, 15, 'square');
      else if (e === 'stick') beep(sound, 220, 30, 'triangle');
      else if (e === 'pop') {
        beep(sound, 760, 90, 'sine');
        haptic(ctx.settings.vibration, 12);
      } else if (e === 'drop') {
        beep(sound, 980, 160, 'triangle');
        haptic(ctx.settings.vibration, [15, 30, 15]);
      } else if (e === 'ceiling') {
        beep(sound, 120, 200, 'sawtooth');
        shake = 0.35;
      } else if (e === 'clear') {
        beep(sound, 1046, 300, 'triangle');
        popups.push({ text: S.clear, x: W / 2, y: H / 2 - 60, t: 0 });
      } else if (e === 'over') {
        beep(sound, 100, 500, 'sawtooth');
        endT = 0;
      }
    }
    if (events.length) status();
    if (s.score > before) {
      ctx.onScore(s.score);
      popups.push({ text: `+${s.score - before}`, x: W / 2, y: DEATH_Y - 30, t: 0 });
    }
    popups = popups.filter((p) => (p.t += dt) < 1);
    shake = Math.max(0, shake - dt);
    if (endT >= 0) {
      endT += dt;
      if (endT > 1.2) {
        endT = -1;
        loop.stop();
        render();
        ctx.onGameOver(s.score);
      }
    }
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0b1530');
    bg.addColorStop(1, '#1a1646');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);

    g.save();
    if (shake && !ctx.settings.reducedMotion) g.translate(0, Math.sin(shake * 60) * 3);
    // Ceiling.
    g.fillStyle = '#16264d';
    g.fillRect(0, 0, W, ceilingY(s));
    g.fillStyle = palette.amber;
    g.fillRect(0, ceilingY(s) - 3, W, 3);
    s.grid.forEach((row, r) => row.forEach((v, c) => v && drawBubble(g, v, cellX(r, c), cellY(s, r))));
    g.restore();

    // Danger line.
    g.strokeStyle = 'rgba(248,113,113,0.5)';
    g.setLineDash([6, 6]);
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, DEATH_Y);
    g.lineTo(W, DEATH_Y);
    g.stroke();
    g.setLineDash([]);

    // Aiming guide.
    if (!s.shot && !s.over) {
      const pts = tracePath(s, s.angle);
      g.fillStyle = BUBBLES[s.current - 1]!.fill;
      let acc = 0;
      for (let k = 1; k < pts.length; k++) {
        const a = pts[k - 1]!;
        const b = pts[k]!;
        const len = Math.hypot(b.x - a.x, b.y - a.y);
        for (let d = (14 - (acc % 14)) % 14; d < len; d += 14) {
          const t = d / len;
          g.globalAlpha = aiming ? 0.8 : 0.4;
          g.beginPath();
          g.arc(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, 2.5, 0, Math.PI * 2);
          g.fill();
        }
        acc += len;
      }
      g.globalAlpha = 1;
    }

    for (const p of s.popping) drawBubble(g, p.color, p.x, p.y, 1 + p.t * 1.5, 1 - p.t / 0.3);
    for (const f of s.falling) drawBubble(g, f.color, f.x, f.y);
    if (s.shot) drawBubble(g, s.shot.color, s.shot.x, s.shot.y);

    // Shooter.
    g.fillStyle = '#16264d';
    g.beginPath();
    g.arc(SHOOTER.x, SHOOTER.y + 6, R + 10, Math.PI, 0);
    g.fill();
    g.strokeStyle = palette.muted;
    g.lineWidth = 5;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(SHOOTER.x, SHOOTER.y);
    g.lineTo(SHOOTER.x + Math.cos(s.angle) * (R + 18), SHOOTER.y - Math.sin(s.angle) * (R + 18));
    g.stroke();
    g.lineCap = 'butt';
    if (!s.over) drawBubble(g, s.current, SHOOTER.x, SHOOTER.y);
    drawBubble(g, s.next, NEXT.x, NEXT.y, 0.7);
    g.fillStyle = palette.muted;
    g.font = '600 11px system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText(S.next, NEXT.x + 10, NEXT.y + 26);

    // Ceiling warning: dots for shots left before it drops.
    const total = TUNING[s.difficulty].misses;
    for (let k = 0; k < total; k++) {
      g.fillStyle = k < total - s.misses ? palette.cyan : 'rgba(148,163,184,0.25)';
      g.beginPath();
      g.arc(24 + k * 13, SHOOTER.y + 22, 4, 0, Math.PI * 2);
      g.fill();
    }

    for (const p of popups) {
      g.globalAlpha = Math.max(0, 1 - p.t);
      g.fillStyle = palette.amber;
      g.font = '800 22px ui-monospace, Menlo, monospace';
      g.textAlign = 'center';
      g.fillText(p.text, p.x, p.y - p.t * 30);
      g.globalAlpha = 1;
    }
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    s = createBubbleState(rng, toDifficulty(ctx.variant()));
    aiming = false;
    turn = 0;
    popups = [];
    endT = -1;
    ctx.onScore(0);
    status();
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    // Dev-only hook for scripts and tests; stripped from production builds.
    (window as unknown as { __bubbleState?: () => BubbleState }).__bubbleState = () => s;
  }

  const doFire = () => {
    if (fire(s)) beep(ctx.settings.sound, 420, 40, 'triangle');
  };
  const doSwap = () => {
    swap(s);
    beep(ctx.settings.sound, 520, 25, 'square');
  };

  return {
    start: () => loop.start(),
    pause() {
      aiming = false;
      turn = 0;
      loop.stop();
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(action: InputAction) {
      if (endT >= 0 || s.over) return;
      if (action.type === 'pointer') {
        const { x, y } = action;
        if (action.phase === 'down') {
          // Tapping the shooter or the next bubble swaps them.
          if (Math.hypot(x - SHOOTER.x, y - SHOOTER.y) < R + 8 || Math.hypot(x - NEXT.x, y - NEXT.y) < R + 12) return doSwap();
          aiming = true;
        }
        // Aim at the finger (or a hovering mouse); below the shooter still aims upwards.
        if (action.phase === 'up' && !aiming) return;
        aimAt(s, x, Math.min(y, SHOOTER.y - 30));
        if (action.phase === 'up' && aiming) {
          aiming = false;
          doFire();
        }
        return;
      }
      if (action.type === 'direction') {
        const d = action.dir === 'left' ? -1 : action.dir === 'right' ? 1 : 0;
        if (d) turn = action.pressed ? d : turn === d ? 0 : turn;
        else if (action.dir === 'down' && action.pressed) doSwap();
        else if (action.dir === 'up' && action.pressed) doFire();
        return;
      }
      if (action.type === 'primary') doFire();
    },
    dispose: () => loop.stop(),
  };
}
