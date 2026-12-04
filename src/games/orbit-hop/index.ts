import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { palette, prepareContext } from '../shared/canvas';
import { createRng } from '../shared/math';
import { beep, haptic } from '../shared/sound';
import { createOrbitState, H, launch, STAR_RADIUS, stepOrbit, W, type OrbitState } from './logic';
import { toDifficulty } from '../shared/difficulty';
import { pickStrings } from '../shared/i18n';
import { STRINGS } from './strings';

const PLANET_COLORS = [
  { body: '#2dd4bf', shade: '#0f766e' },
  { body: '#fbbf24', shade: '#b45309' },
  { body: '#a78bfa', shade: '#6d28d9' },
  { body: '#f87171', shade: '#b91c1c' },
  { body: '#60a5fa', shade: '#1d4ed8' },
];

interface BgStar {
  x: number;
  y: number;
  size: number;
  depth: number;
}

export default function createOrbitHop(ctx: GameContext): Game {
  const S = pickStrings(STRINGS, ctx.locale());
  const rng = createRng();
  // Decorative starfield has its own fixed seed so it never affects level generation.
  const bgRng = createRng(7);
  const bg: BgStar[] = Array.from({ length: 70 }, () => ({
    x: bgRng() * W,
    y: bgRng() * H,
    size: bgRng() < 0.15 ? 2 : 1,
    depth: 0.15 + bgRng() * 0.35,
  }));
  let s: OrbitState = createOrbitState(rng, toDifficulty(ctx.variant()));
  let trail: { x: number; y: number }[] = [];
  let flash = 0;

  const status = () => ctx.onStatus?.(S.status(s.maxIndex));

  const update = (dt: number) => {
    const events = stepOrbit(s, dt);
    if (flash > 0) flash = Math.max(0, flash - dt);
    trail.push({ x: s.sat.x, y: s.sat.y });
    if (trail.length > 18) trail.shift();
    for (const e of events) {
      if (e === 'capture') {
        beep(ctx.settings.sound, 520 + Math.min(s.maxIndex, 20) * 15, 70, 'triangle');
        haptic(ctx.settings.vibration, 15);
        if (!ctx.settings.reducedMotion) flash = 0.25;
        ctx.onScore(s.score);
        status();
      } else if (e === 'star') {
        beep(ctx.settings.sound, 1046, 50, 'sine');
        ctx.onScore(s.score);
      } else if (e === 'over') {
        beep(ctx.settings.sound, 110, 300, 'sawtooth');
        loop.stop();
        render();
        ctx.onGameOver(s.score);
      }
    }
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    g.fillStyle = '#070e22';
    g.fillRect(0, 0, W, H);

    // Parallax starfield
    g.fillStyle = palette.muted;
    for (const st of bg) {
      const y = (((st.y - s.camY * st.depth) % H) + H) % H;
      g.globalAlpha = 0.35 + st.depth;
      g.fillRect(st.x, y, st.size, st.size);
    }
    g.globalAlpha = 1;

    g.save();
    g.translate(0, -s.camY);

    // Orbit rings
    s.planets.forEach((p, i) => {
      if (p.y - s.camY > H + 120 || p.y - s.camY < -120) return;
      g.setLineDash(i === s.current ? [] : [6, 8]);
      g.lineWidth = i === s.current ? 2 : 1.5;
      g.strokeStyle = i === s.current ? 'rgba(45,212,191,0.55)' : 'rgba(159,176,208,0.35)';
      g.beginPath();
      g.arc(p.x, p.y, p.orbit, 0, Math.PI * 2);
      g.stroke();
    });
    g.setLineDash([]);

    // Bonus stars
    for (const st of s.stars) {
      if (st.taken) continue;
      g.fillStyle = palette.amber;
      g.beginPath();
      for (let k = 0; k < 10; k++) {
        const r = k % 2 ? STAR_RADIUS * 0.4 : STAR_RADIUS * 0.85;
        const a = -Math.PI / 2 + (k * Math.PI) / 5;
        g.lineTo(st.x + Math.cos(a) * r, st.y + Math.sin(a) * r);
      }
      g.closePath();
      g.fill();
    }

    // Planets
    for (const p of s.planets) {
      if (p.y - s.camY > H + 80 || p.y - s.camY < -80) continue;
      const c = PLANET_COLORS[p.hue]!;
      // Shaded body: dark base with the lit side drawn offset, clipped to the planet.
      g.save();
      g.beginPath();
      g.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      g.clip();
      g.fillStyle = c.shade;
      g.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
      g.fillStyle = c.body;
      g.beginPath();
      g.arc(p.x - p.r * 0.22, p.y - p.r * 0.22, p.r, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = c.shade;
      g.fillRect(p.x - p.r * 0.45, p.y - p.r * 0.35, p.r * 0.25, p.r * 0.25);
      g.restore();
      if (p.hue === 2) {
        g.strokeStyle = 'rgba(230,237,247,0.6)';
        g.lineWidth = 2;
        g.beginPath();
        g.ellipse(p.x, p.y, p.r * 1.6, p.r * 0.45, -0.3, 0, Math.PI * 2);
        g.stroke();
      }
    }

    // Aim guide along the launch tangent: long early on, subtle later.
    if (!s.flying) {
      const dir = Math.sign(s.omega) || 1;
      const tx = -Math.sin(s.angle) * dir;
      const ty = Math.cos(s.angle) * dir;
      const len = s.maxIndex < 5 ? 170 : 60;
      g.strokeStyle = 'rgba(230,237,247,0.35)';
      g.lineWidth = 2;
      g.setLineDash([3, 7]);
      g.beginPath();
      g.moveTo(s.sat.x + tx * 12, s.sat.y + ty * 12);
      g.lineTo(s.sat.x + tx * len, s.sat.y + ty * len);
      g.stroke();
      g.setLineDash([]);
    }

    // Trail
    trail.forEach((t, i) => {
      g.globalAlpha = (i / trail.length) * 0.6;
      g.fillStyle = palette.cyan;
      const sz = 2 + (i / trail.length) * 3;
      g.fillRect(t.x - sz / 2, t.y - sz / 2, sz, sz);
    });
    g.globalAlpha = 1;

    // Satellite: a bright diamond
    g.fillStyle = palette.text;
    g.beginPath();
    g.moveTo(s.sat.x, s.sat.y - 8);
    g.lineTo(s.sat.x + 6, s.sat.y);
    g.lineTo(s.sat.x, s.sat.y + 8);
    g.lineTo(s.sat.x - 6, s.sat.y);
    g.closePath();
    g.fill();

    g.restore();

    if (flash > 0) {
      g.fillStyle = `rgba(45,212,191,${flash * 0.4})`;
      g.fillRect(0, 0, W, H);
    }

    if (s.maxIndex === 0 && !s.flying) {
      g.fillStyle = palette.muted;
      g.font = '600 18px system-ui, sans-serif';
      g.textAlign = 'center';
      g.fillText(S.launch, W / 2, H - 40);
    }
  };

  const loop = createLoop(update, render);

  // Dev-only hook used by scripts/capture-media.mjs to steer the demo
  // recording. Vite removes this block from production builds.
  if (import.meta.env.DEV) {
    (window as unknown as { __orbitHopState?: () => OrbitState }).__orbitHopState = () => s;
  }

  const reset = () => {
    loop.stop();
    s = createOrbitState(rng, toDifficulty(ctx.variant()));
    // Snap the camera so the first frame is framed correctly.
    s.camY = s.planets[0]!.y - H * 0.68;
    trail = [];
    flash = 0;
    ctx.onScore(0);
    status();
    render();
  };
  reset();

  return {
    start: () => loop.start(),
    pause: () => loop.stop(),
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      const go = a.type === 'primary' || (a.type === 'direction' && a.pressed && a.dir === 'up');
      if (go && launch(s)) beep(ctx.settings.sound, 300, 40);
    },
    dispose: () => loop.stop(),
  };
}
