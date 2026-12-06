import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { palette, prepareContext } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { createRng } from '../shared/math';
import type { Difficulty } from '../shared/difficulty';
import { LAYOUT, SHAPES, deal, finished, hide, newState, pick, points, type State } from './logic';
import { drawShape } from '../shared/shapes';
import { STRINGS } from './strings';

export const W = 360;
export const H = 560;
const TOP = 52;
const GAP = 10;
const SHOW_TIME = 0.9;

export default function createMemoryMatch(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const rng = createRng();
  let level: Difficulty = 'normal';
  let st: State = newState(deal(8, rng));
  /** 0 face down … 1 face up, eased for the flip. */
  let face: number[] = [];
  /** Little hop when a pair is found. */
  let pop: number[] = [];
  let showT = 0;
  let cursor = 0;
  let showCursor = false;
  let done = false;
  let doneT = 0;
  let score = 0;

  const dims = () => {
    const { cols, rows } = LAYOUT[level];
    const cw = Math.floor((W - 24 - GAP * (cols - 1)) / cols);
    const ch = Math.floor((H - TOP - 16 - GAP * (rows - 1)) / rows);
    const size = { w: Math.min(cw, Math.round(ch * 0.82)), h: ch };
    const x0 = (W - (cols * size.w + GAP * (cols - 1))) / 2;
    return { cols, rows, ...size, x0 };
  };
  const rect = (i: number) => {
    const d = dims();
    return { x: d.x0 + (i % d.cols) * (d.w + GAP), y: TOP + Math.floor(i / d.cols) * (d.h + GAP), w: d.w, h: d.h };
  };

  const status = () => ctx.onStatus?.(S.status(level));

  const tap = (i: number) => {
    if (done) return;
    if (st.phase === 'show') {
      // Tapping while a miss is showing turns them back straight away.
      hide(st);
    }
    const res = pick(st, i);
    if (!res) return;
    if (res === 'flip') beep(ctx.settings.sound, 520, 40, 'triangle', 0.03);
    else if (res === 'match') {
      const [a, b] = [i, st.deck.findIndex((d, k) => k !== i && d === st.deck[i])];
      pop[a] = pop[b!] = 1;
      beep(ctx.settings.sound, 660, 70, 'triangle', 0.04);
      setTimeout(() => beep(ctx.settings.sound, 880, 90, 'triangle', 0.04), 90);
      haptic(ctx.settings.vibration, 25);
      if (finished(st)) {
        done = true;
        doneT = 0;
        score = points(level, st.deck.length / 2, st.turns);
        ctx.onScore(score);
        setTimeout(() => beep(ctx.settings.sound, 1046, 260, 'triangle', 0.045), 220);
      }
    } else {
      showT = SHOW_TIME;
      beep(ctx.settings.sound, 300, 60, 'sine', 0.03);
    }
  };

  const update = (dt: number) => {
    const k = ctx.settings.reducedMotion ? 1 : Math.min(1, dt * 10);
    for (let i = 0; i < face.length; i++) {
      const target = st.matched[i] || st.open.includes(i) ? 1 : 0;
      face[i]! += (target - face[i]!) * k;
      if (pop[i]! > 0) pop[i] = Math.max(0, pop[i]! - dt * 2.5);
    }
    if (st.phase === 'show') {
      showT -= dt;
      if (showT <= 0) hide(st);
    }
    if (done) {
      doneT += dt;
      if (doneT > 1.6) {
        loop.stop();
        render();
        ctx.onShareText?.(S.share(level, st.turns));
        ctx.onGameOver(score);
      }
    }
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    g.fillStyle = palette.bg;
    g.fillRect(0, 0, W, H);

    const pairs = st.deck.length / 2;
    const found = st.matched.filter(Boolean).length / 2;
    g.textBaseline = 'middle';
    g.textAlign = 'left';
    g.fillStyle = palette.text;
    g.font = '800 17px system-ui, sans-serif';
    g.fillText(S.turns(st.turns), 16, 24);
    g.textAlign = 'right';
    g.fillStyle = done ? palette.amber : palette.muted;
    g.font = '700 15px system-ui, sans-serif';
    g.fillText(done ? S.allFound : S.found(found, pairs), W - 16, 24);

    for (let i = 0; i < st.deck.length; i++) {
      const r = rect(i);
      const f = face[i] ?? 0;
      const sx = Math.abs(Math.cos(f * Math.PI));
      const lift = Math.sin((pop[i] ?? 0) * Math.PI) * 8;
      const cx = r.x + r.w / 2;
      const cy = r.y + r.h / 2 - lift;
      g.save();
      g.translate(cx, cy);
      g.scale(Math.max(0.02, sx), 1);
      const up = f > 0.5;
      g.fillStyle = up ? (st.matched[i] ? '#e8f7f1' : '#f8fafc') : '#3b5bdb';
      g.beginPath();
      g.roundRect(-r.w / 2, -r.h / 2, r.w, r.h, 12);
      g.fill();
      if (up) {
        drawShape(g, SHAPES[st.deck[i]!]!, 0, 0, Math.min(r.w, r.h) * 0.66);
        if (st.matched[i]) {
          g.strokeStyle = '#34d399';
          g.lineWidth = 3;
          g.beginPath();
          g.roundRect(-r.w / 2 + 1.5, -r.h / 2 + 1.5, r.w - 3, r.h - 3, 11);
          g.stroke();
        }
      } else {
        // Card back: soft dots pattern.
        g.fillStyle = 'rgba(255,255,255,0.16)';
        for (let yy = -2; yy <= 2; yy++)
          for (let xx = -1; xx <= 1; xx++) {
            g.beginPath();
            g.arc(xx * r.w * 0.28, yy * r.h * 0.19, Math.min(r.w, r.h) * 0.06, 0, Math.PI * 2);
            g.fill();
          }
        g.strokeStyle = 'rgba(255,255,255,0.35)';
        g.lineWidth = 2;
        g.beginPath();
        g.roundRect(-r.w / 2 + 5, -r.h / 2 + 5, r.w - 10, r.h - 10, 8);
        g.stroke();
      }
      g.restore();
      if (showCursor && i === cursor) {
        g.strokeStyle = palette.amber;
        g.lineWidth = 3;
        g.beginPath();
        g.roundRect(r.x - 4, r.y - 4, r.w + 8, r.h + 8, 14);
        g.stroke();
      }
    }
    g.textBaseline = 'alphabetic';
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    const v = ctx.variant();
    level = v === 'easy' || v === 'hard' ? v : 'normal';
    const { cols, rows } = LAYOUT[level];
    st = newState(deal((cols * rows) / 2, rng));
    face = st.deck.map(() => 0);
    pop = st.deck.map(() => 0);
    showT = 0;
    cursor = 0;
    showCursor = false;
    done = false;
    doneT = 0;
    score = 0;
    ctx.onScore(0);
    status();
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    (window as unknown as { __memory?: () => State }).__memory = () => st;
  }

  return {
    start: () => loop.start(),
    pause: () => loop.stop(),
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (done) return;
      if (a.type === 'pointer') {
        if (a.phase !== 'down') return;
        showCursor = false;
        for (let i = 0; i < st.deck.length; i++) {
          const r = rect(i);
          if (a.x >= r.x && a.x <= r.x + r.w && a.y >= r.y && a.y <= r.y + r.h) {
            cursor = i;
            return tap(i);
          }
        }
      } else if (a.type === 'direction' && a.pressed) {
        showCursor = true;
        const { cols } = dims();
        const n = st.deck.length;
        if (a.dir === 'left') cursor = (cursor + n - 1) % n;
        else if (a.dir === 'right') cursor = (cursor + 1) % n;
        else if (a.dir === 'up') cursor = (cursor - cols + n) % n;
        else cursor = (cursor + cols) % n;
      } else if (a.type === 'primary') {
        if (!showCursor) showCursor = true;
        else tap(cursor);
      }
    },
    dispose: () => loop.stop(),
  };
}
