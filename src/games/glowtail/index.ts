import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { palette, prepareContext } from '../shared/canvas';
import { createRng } from '../shared/math';
import { beep, haptic } from '../shared/sound';
import { toDifficulty } from '../shared/difficulty';
import { createGlowState, GOLD_TTL, H, HEAD_R, ORB_R, setTarget, stepGlow, TUNING, W, type GlowState } from './logic';
import { pickStrings } from '../shared/i18n';
import { STRINGS } from './strings';

const BODY = { head: '#5eead4', tail: '#6d28d9' };

/** Blend two #rrggbb colours. */
function mix(a: string, b: string, t: number): string {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (shift: number) => Math.round(((pa >> shift) & 255) * (1 - t) + ((pb >> shift) & 255) * t);
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}

export default function createGlowtail(ctx: GameContext): Game {
  const S = pickStrings(STRINGS, ctx.locale());
  const rng = createRng();
  // Decorative plankton with a fixed seed, so it never affects orb placement.
  const bgRng = createRng(11);
  const motes = Array.from({ length: 46 }, () => ({ x: bgRng() * W, y: bgRng() * H, r: 0.8 + bgRng() * 1.4, p: bgRng() * 6 }));
  let s: GlowState = createGlowState(rng, toDifficulty(ctx.variant()));
  /** Where the player is pointing, for the marker (kept after arrival). */
  let marker: { x: number; y: number } | null = null;
  let pop: { x: number; y: number; t: number; gold: boolean } | null = null;

  const status = () => ctx.onStatus?.(S.status(s.eaten));

  const update = (dt: number) => {
    const events = stepGlow(s, dt);
    if (pop) {
      pop.t += dt;
      if (pop.t > 0.4) pop = null;
    }
    for (const e of events) {
      if (e === 'orb' || e === 'gold') {
        const gold = e === 'gold';
        beep(ctx.settings.sound, gold ? 988 : 620 + Math.min(s.eaten, 30) * 8, gold ? 90 : 45, gold ? 'triangle' : 'sine');
        haptic(ctx.settings.vibration, gold ? [12, 40, 12] : 8);
        if (!ctx.settings.reducedMotion) pop = { x: s.head.x, y: s.head.y, t: 0, gold };
        ctx.onScore(s.score);
        status();
      } else if (e === 'over') {
        beep(ctx.settings.sound, 120, 320, 'sawtooth');
        loop.stop();
        render();
        ctx.onGameOver(s.score);
        return;
      }
    }
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    const still = ctx.settings.reducedMotion;
    const wrap = TUNING[s.difficulty].wrap;

    // Deep-water background.
    const bgGrad = g.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, '#071229');
    bgGrad.addColorStop(1, '#0b1a3a');
    g.fillStyle = bgGrad;
    g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(148, 197, 255, 0.18)';
    for (const m of motes) {
      const y = still ? m.y : (m.y - s.time * 6 + H) % H;
      g.beginPath();
      g.arc(m.x + (still ? 0 : Math.sin(s.time + m.p) * 3), y, m.r, 0, Math.PI * 2);
      g.fill();
    }

    // Walls: solid glow on Normal/Hard, dashed on Easy (they wrap around).
    g.strokeStyle = wrap ? palette.muted : 'rgba(248, 113, 113, 0.55)';
    g.lineWidth = 3;
    if (wrap) g.setLineDash([8, 10]);
    g.strokeRect(1.5, 1.5, W - 3, H - 3);
    g.setLineDash([]);

    // Orbs.
    for (const o of s.orbs) {
      const pulse = still ? 1 : 1 + 0.12 * Math.sin(s.time * 5 + o.x);
      const blink = o.gold && o.ttl < 1.5 && !still ? 0.4 + 0.6 * Math.abs(Math.sin(o.ttl * 10)) : 1;
      g.globalAlpha = blink;
      const col = o.gold ? palette.amber : palette.violet;
      const glow = g.createRadialGradient(o.x, o.y, 0, o.x, o.y, ORB_R * 3 * pulse);
      glow.addColorStop(0, o.gold ? 'rgba(251,191,36,0.55)' : 'rgba(167,139,250,0.5)');
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = glow;
      g.beginPath();
      g.arc(o.x, o.y, ORB_R * 3 * pulse, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = col;
      g.beginPath();
      g.arc(o.x, o.y, ORB_R * pulse, 0, Math.PI * 2);
      g.fill();
      if (o.gold) {
        // Countdown ring.
        g.strokeStyle = palette.amber;
        g.lineWidth = 2;
        g.beginPath();
        g.arc(o.x, o.y, ORB_R + 6, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * o.ttl) / GOLD_TTL);
        g.stroke();
      }
      g.globalAlpha = 1;
    }

    // Pointer marker.
    if (marker && !s.over) {
      g.strokeStyle = 'rgba(94, 234, 212, 0.45)';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(marker.x, marker.y, 12, 0, Math.PI * 2);
      g.stroke();
    }

    // Body: tail first so the head draws on top. Thick round segments that
    // taper and shift from mint to violet.
    const pts = [s.head, ...s.body];
    g.lineCap = 'round';
    g.lineJoin = 'round';
    const n = pts.length;
    for (let i = n - 1; i > 0; i--) {
      const a = pts[i]!;
      const b = pts[i - 1]!;
      if (Math.abs(a.x - b.x) > 40 || Math.abs(a.y - b.y) > 40) continue; // wrapped
      const t = i / n;
      g.strokeStyle = mix(BODY.head, BODY.tail, t);
      g.lineWidth = HEAD_R * 2 * (1 - t * 0.4);
      g.beginPath();
      g.moveTo(a.x, a.y);
      g.lineTo(b.x, b.y);
      g.stroke();
    }

    // Head with eyes looking where it swims.
    const hx = s.head.x;
    const hy = s.head.y;
    g.fillStyle = s.over ? palette.red : BODY.head;
    g.beginPath();
    g.arc(hx, hy, HEAD_R + 1, 0, Math.PI * 2);
    g.fill();
    const ex = Math.cos(s.angle);
    const ey = Math.sin(s.angle);
    for (const side of [-1, 1]) {
      const cx = hx + ex * 4 - ey * 5.5 * side;
      const cy = hy + ey * 4 + ex * 5.5 * side;
      g.fillStyle = '#062a26';
      g.beginPath();
      g.arc(cx, cy, 3, 0, Math.PI * 2);
      g.fill();
    }

    if (pop) {
      const k = pop.t / 0.4;
      g.strokeStyle = pop.gold ? palette.amber : palette.violet;
      g.globalAlpha = 1 - k;
      g.lineWidth = 3;
      g.beginPath();
      g.arc(pop.x, pop.y, HEAD_R + 6 + k * 26, 0, Math.PI * 2);
      g.stroke();
      g.globalAlpha = 1;
    }

  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    s = createGlowState(rng, toDifficulty(ctx.variant()));
    marker = null;
    pop = null;
    ctx.onScore(0);
    status();
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    // Dev-only hook for scripts/capture-media.mjs; stripped from production builds.
    (window as unknown as { __glowtailState?: () => GlowState }).__glowtailState = () => s;
  }

  return {
    start: () => loop.start(),
    pause() {
      s.keys.left = s.keys.right = false;
      loop.stop();
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(action: InputAction) {
      if (action.type === 'pointer') {
        if (action.phase === 'up') {
          // Lifting the finger: keep swimming straight.
          setTarget(s, null);
          marker = null;
          return;
        }
        const p = { x: Math.min(Math.max(action.x, 0), W), y: Math.min(Math.max(action.y, 0), H) };
        marker = p;
        setTarget(s, p);
      } else if (action.type === 'direction') {
        if (action.dir === 'left') s.keys.left = action.pressed;
        if (action.dir === 'right') s.keys.right = action.pressed;
      }
    },
    dispose: () => loop.stop(),
  };
}
