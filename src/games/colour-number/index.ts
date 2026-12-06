import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { palette, prepareContext } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { createRng } from '../shared/math';
import { complete, numbers, pickDesign, points, type Design, type Size } from './logic';
import { STRINGS } from './strings';

export const W = 360;
export const H = 580;
const GY = 46;
const SPAN = 336;
const SW_Y = GY + SPAN + 44;

/** Readable number colour on a swatch. */
const inkFor = (hex: string) => {
  const v = parseInt(hex.slice(1), 16);
  const lum = 0.299 * ((v >> 16) & 255) + 0.587 * ((v >> 8) & 255) + 0.114 * (v & 255);
  return lum > 150 ? '#0f172a' : '#ffffff';
};

export default function createColourNumber(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const rng = createRng();
  let size: Size = 'small';
  let d: Design = pickDesign(size, rng);
  let target: number[] = [];
  let painted: number[] = [];
  let n = 10;
  let sel = 1;
  let cursor = 0;
  let showCursor = false;
  let dragging = false;
  let slips = 0;
  let done = false;
  let doneT = 0;
  let score = 0;

  const cell = () => Math.floor(SPAN / n);
  const gx = () => Math.round((W - cell() * n) / 2);
  const swatches = () => {
    const k = d.palette.length;
    const r = Math.min(22, Math.floor((W - 24) / k / 2) - 3);
    const step = Math.min(56, (W - 24) / k);
    const x0 = W / 2 - (step * (k - 1)) / 2;
    return d.palette.map((p, i) => ({ x: x0 + i * step, y: SW_Y, r, colour: p[1], num: i + 1 }));
  };
  const status = () => ctx.onStatus?.(S.status(size));
  const left = (num: number) => target.filter((t, i) => t === num && painted[i] !== t).length;

  const paint = (i: number) => {
    if (done || painted[i] === sel) return;
    painted[i] = sel;
    if (target[i] !== sel) {
      slips++;
      beep(ctx.settings.sound, 220, 40, 'sine', 0.025);
    } else beep(ctx.settings.sound, 500 + sel * 40, 18, 'triangle', 0.02);
    if (complete(target, painted)) {
      done = true;
      doneT = 0;
      score = points(size, slips);
      ctx.onScore(score);
      beep(ctx.settings.sound, 988, 300, 'triangle', 0.045);
      haptic(ctx.settings.vibration, [20, 40, 20, 40, 40]);
    } else if (target[i] === sel && !left(sel)) {
      // This colour is finished: move on to the next one that still needs painting.
      const next = d.palette.findIndex((_, k) => left(k + 1) > 0);
      if (next >= 0) sel = next + 1;
      setTimeout(() => beep(ctx.settings.sound, 784, 80, 'triangle', 0.035), 40);
    }
  };

  const cellAt = (x: number, y: number) => {
    const c = Math.floor((x - gx()) / cell());
    const r = Math.floor((y - GY) / cell());
    return c >= 0 && c < n && r >= 0 && r < n ? r * n + c : -1;
  };

  const update = (dt: number) => {
    if (done) {
      doneT += dt;
      if (doneT > 2.2) {
        loop.stop();
        render();
        ctx.onShareText?.(S.share(S.names[d.id as keyof typeof S.names] ?? d.id, slips));
        ctx.onGameOver(score);
      }
    }
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    g.fillStyle = palette.bg;
    g.fillRect(0, 0, W, H);
    const cs = cell();
    const x0 = gx();

    g.textBaseline = 'middle';
    g.textAlign = 'left';
    g.fillStyle = palette.text;
    g.font = '800 16px system-ui, sans-serif';
    const total = target.length;
    const good = target.filter((t, i) => painted[i] === t).length;
    g.fillText(done ? S.names[d.id as keyof typeof S.names] ?? '' : S.progress(Math.floor((good / total) * 100)), 14, 22);
    g.textAlign = 'right';
    g.fillStyle = done ? palette.amber : palette.muted;
    g.font = '700 14px system-ui, sans-serif';
    g.fillText(done ? S.done : S.slips(slips), W - 14, 22);

    // Picture.
    g.fillStyle = '#ffffff';
    g.fillRect(x0, GY, cs * n, cs * n);
    const reveal = done ? Math.min(1, doneT * 2) : 0;
    for (let i = 0; i < total; i++) {
      const x = x0 + (i % n) * cs;
      const y = GY + Math.floor(i / n) * cs;
      const p = painted[i]!;
      const t = target[i]!;
      if (p) {
        g.fillStyle = d.palette[p - 1]![1];
        g.fillRect(x, y, cs, cs);
      } else if (t === sel && !done) {
        g.fillStyle = 'rgba(148,163,184,0.45)';
        g.fillRect(x, y, cs, cs);
      }
      if (!done && p !== t) {
        g.fillStyle = p ? inkFor(d.palette[p - 1]![1]) : t === sel ? '#0f172a' : '#64748b';
        g.font = `${t === sel ? 800 : 600} ${Math.round(cs * 0.48)}px system-ui, sans-serif`;
        g.textAlign = 'center';
        g.fillText(String(t), x + cs / 2, y + cs / 2 + 1);
        if (p) {
          // A wrong colour: mark the corner.
          g.fillStyle = '#dc2626';
          g.beginPath();
          g.moveTo(x + cs, y);
          g.lineTo(x + cs, y + cs * 0.35);
          g.lineTo(x + cs - cs * 0.35, y);
          g.closePath();
          g.fill();
        }
      }
    }
    // Grid lines fade away when the picture is finished.
    g.strokeStyle = `rgba(100,116,139,${0.35 * (1 - reveal)})`;
    g.lineWidth = 1;
    g.beginPath();
    for (let k = 0; k <= n; k++) {
      g.moveTo(x0 + k * cs + 0.5, GY);
      g.lineTo(x0 + k * cs + 0.5, GY + n * cs);
      g.moveTo(x0, GY + k * cs + 0.5);
      g.lineTo(x0 + n * cs, GY + k * cs + 0.5);
    }
    g.stroke();
    if (showCursor && !done) {
      g.strokeStyle = palette.amber;
      g.lineWidth = 3;
      g.strokeRect(x0 + (cursor % n) * cs + 1.5, GY + Math.floor(cursor / n) * cs + 1.5, cs - 3, cs - 3);
    }

    // Swatches.
    for (const s of swatches()) {
      const finished = !left(s.num);
      g.fillStyle = s.colour;
      g.beginPath();
      g.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = s.num === sel ? palette.amber : 'rgba(148,163,184,0.6)';
      g.lineWidth = s.num === sel ? 4 : 1.5;
      g.beginPath();
      g.arc(s.x, s.y, s.r + (s.num === sel ? 4 : 0), 0, Math.PI * 2);
      g.stroke();
      g.fillStyle = inkFor(s.colour);
      g.font = `800 ${Math.round(s.r * 0.9)}px system-ui, sans-serif`;
      g.textAlign = 'center';
      g.fillText(finished ? '✓' : String(s.num), s.x, s.y + 1);
    }
    g.fillStyle = palette.muted;
    g.font = '13px system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText(done ? S.lovely : S.left(left(sel)), W / 2, SW_Y + 44);
    g.textBaseline = 'alphabetic';
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    size = ctx.variant() === 'big' ? 'big' : 'small';
    d = pickDesign(size, rng, d?.id);
    target = numbers(d);
    n = d.rows.length;
    painted = target.map(() => 0);
    sel = 1;
    cursor = 0;
    showCursor = false;
    dragging = false;
    slips = 0;
    done = false;
    doneT = 0;
    score = 0;
    ctx.onScore(0);
    status();
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    (window as unknown as { __colour?: () => { d: Design; target: number[]; painted: number[] } }).__colour = () => ({ d, target, painted });
  }

  return {
    start: () => loop.start(),
    pause() {
      dragging = false;
      loop.stop();
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (done) return;
      if (a.type === 'pointer') {
        if (a.phase === 'down') {
          showCursor = false;
          const sw = swatches().find((s) => Math.hypot(s.x - a.x, s.y - a.y) <= s.r + 8);
          if (sw) {
            sel = sw.num;
            beep(ctx.settings.sound, 600, 25, 'square', 0.015);
            return;
          }
          const i = cellAt(a.x, a.y);
          if (i >= 0) {
            dragging = true;
            paint(i);
          }
        } else if (a.phase === 'move' && dragging) {
          const i = cellAt(a.x, a.y);
          if (i >= 0) paint(i);
        } else if (a.phase === 'up') dragging = false;
      } else if (a.type === 'direction' && a.pressed) {
        showCursor = true;
        const r = Math.floor(cursor / n);
        const c = cursor % n;
        if (a.dir === 'up') cursor = ((r + n - 1) % n) * n + c;
        else if (a.dir === 'down') cursor = ((r + 1) % n) * n + c;
        else if (a.dir === 'left') cursor = r * n + ((c + n - 1) % n);
        else cursor = r * n + ((c + 1) % n);
      } else if (a.type === 'primary') {
        if (!showCursor) showCursor = true;
        else paint(cursor);
      } else if (a.type === 'digit' && a.value >= 1 && a.value <= d.palette.length) sel = a.value;
    },
    dispose: () => loop.stop(),
  };
}
