import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { palette, prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { createRng } from '../shared/math';
import type { Difficulty } from '../shared/difficulty';
import { LAYOUT, SHAPES, TRAIL, TWIN_COLOURS, deal, dealTrail, finished, hide, isTwin, newState, pick, points, shapeOf, swapTwo, trailPar, trailStars, type State } from './logic';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { drawShape } from '../shared/shapes';
import { STRINGS } from './strings';

export const W = 360;
export const H = 560;
const TOP = 52;
const GAP = 10;
const SHOW_TIME = 0.9;
const KEY = 'memory-match:trail';
type Screen = 'menu' | 'quick' | 'map' | 'trail' | 'cleared';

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
  let screen: Screen = 'menu';
  let lastMode: 'quick' | 'trail' | null = null;
  let tl = 0; // trail level
  const stars: number[] = TRAIL.map(() => 0);
  let restored = false;
  let swapFx: { a: number; b: number; t: number } | null = null;
  let sparks: { x: number; y: number; vx: number; vy: number; life: number; col: string }[] = [];
  let hits: { x: number; y: number; w: number; h: number; on: () => void; off?: boolean }[] = [];
  let focus = 0;
  let time = 0;
  const totalStars = () => stars.reduce((a, b) => a + b, 0);
  const unlocked = () => {
    const i = stars.findIndex((v) => v === 0);
    return i < 0 ? TRAIL.length - 1 : i;
  };

  const dims = () => {
    const { cols, rows } = screen === 'trail' || screen === 'cleared' ? TRAIL[tl]! : LAYOUT[level];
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

  const status = () => ctx.onStatus?.(screen === 'quick' ? S.status(level) : S.trailStatus(totalStars()));

  const tap = (i: number) => {
    if (done) return;
    if (st.phase === 'show') {
      // Tapping while a miss is showing turns them back straight away.
      hideMiss();
    }
    const res = pick(st, i);
    if (!res) return;
    if (res === 'flip') beep(ctx.settings.sound, 520, 40, 'triangle', 0.03);
    else if (res === 'match') {
      const [a, b] = [i, st.deck.findIndex((d, k) => k !== i && d === st.deck[i])];
      pop[a] = pop[b!] = 1;
      for (const k of [a, b!]) {
        const r = rect(k);
        for (let n = 0; n < 10 && !ctx.settings.reducedMotion; n++) {
          const ang = Math.random() * Math.PI * 2;
          const sp = 50 + Math.random() * 90;
          sparks.push({ x: r.x + r.w / 2, y: r.y + r.h / 2, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 30, life: 0.6, col: ['#fde047', '#f472b6', '#34d399'][n % 3]! });
        }
      }
      beep(ctx.settings.sound, 660, 70, 'triangle', 0.04);
      setTimeout(() => beep(ctx.settings.sound, 880, 90, 'triangle', 0.04), 90);
      haptic(ctx.settings.vibration, 25);
      if (finished(st)) {
        done = true;
        doneT = 0;
        if (screen === 'trail') {
          stars[tl] = Math.max(stars[tl]!, trailStars(st.deck.length / 2, st.turns));
          writeJSON(KEY, { stars });
          status();
        } else {
          score = points(level, st.deck.length / 2, st.turns);
          ctx.onScore(score);
        }
        setTimeout(() => beep(ctx.settings.sound, 1046, 260, 'triangle', 0.045), 220);
      }
    } else {
      showT = SHOW_TIME;
      beep(ctx.settings.sound, 300, 60, 'sine', 0.03);
    }
  };
  /** Turn a miss back over; on swap levels, two face-down cards then trade places. */
  const hideMiss = () => {
    hide(st);
    if (screen === 'trail' && TRAIL[tl]!.swap) {
      const sw = swapTwo(st, rng);
      if (sw) {
        swapFx = { a: sw[0], b: sw[1], t: 0 };
        beep(ctx.settings.sound, 440, 50, 'square', 0.02);
      }
    }
  };

  const update = (dt: number) => {
    const k = ctx.settings.reducedMotion ? 1 : Math.min(1, dt * 10);
    for (let i = 0; i < face.length; i++) {
      const target = st.matched[i] || st.open.includes(i) ? 1 : 0;
      face[i]! += (target - face[i]!) * k;
      if (pop[i]! > 0) pop[i] = Math.max(0, pop[i]! - dt * 2.5);
    }
    time += dt;
    if (swapFx) {
      swapFx.t += dt * 2.2;
      if (swapFx.t >= 1) swapFx = null;
    }
    for (const p of sparks) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 160 * dt;
      p.life -= dt;
    }
    sparks = sparks.filter((p) => p.life > 0);
    if (st.phase === 'show') {
      showT -= dt;
      if (showT <= 0) hideMiss();
    }
    if (done && screen === 'trail') {
      doneT += dt;
      if (doneT > 1.2) {
        screen = 'cleared';
        focus = 0;
      }
    } else if (done && screen === 'quick') {
      doneT += dt;
      if (doneT > 1.6) {
        loop.stop();
        render();
        ctx.onShareText?.(S.share(level, st.turns));
        ctx.onGameOver(score);
      }
    }
  };

  const text = (g: CanvasRenderingContext2D, t: string, x: number, y: number, font: string, col: string, align: CanvasTextAlign = 'center', max?: number) => {
    g.font = font;
    g.fillStyle = col;
    g.textAlign = align;
    g.textBaseline = 'middle';
    g.fillText(t, x, y, max);
  };
  const button = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, label: string, col: string, on: () => void, off = false) => {
    g.globalAlpha = off ? 0.4 : 1;
    g.fillStyle = col;
    roundRectPath(g, x, y, w, h, 14);
    g.fill();
    if (showCursor && hits.length === focus) {
      g.strokeStyle = palette.amber;
      g.lineWidth = 3;
      g.stroke();
    }
    text(g, label, x + w / 2, y + h / 2 + 1, '800 17px system-ui, sans-serif', '#fff', 'center', w - 10);
    g.globalAlpha = 1;
    hits.push({ x, y, w, h, on, off });
  };
  const table = (g: CanvasRenderingContext2D) => {
    const bg = g.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, H * 0.75);
    bg.addColorStop(0, '#1e3a8a');
    bg.addColorStop(1, '#0b1530');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,255,255,0.05)';
    for (let k = 0; k < 30; k++) {
      g.beginPath();
      g.arc((k * 97) % W, (k * 59 + 11) % H, 2 + (k % 3), 0, Math.PI * 2);
      g.fill();
    }
  };

  const renderBoard = (g: CanvasRenderingContext2D) => {
    table(g);
    const pairs = st.deck.length / 2;
    const found = st.matched.filter(Boolean).length / 2;
    g.textBaseline = 'middle';
    text(g, screen === 'quick' ? S.turns(st.turns) : S.trailTurns(st.turns, trailPar(pairs)), 16, 24, '800 17px system-ui, sans-serif', palette.text, 'left');
    text(g, done ? S.allFound : S.found(found, pairs), W - 16, 24, '700 15px system-ui, sans-serif', done ? palette.amber : palette.muted, 'right');
    if (screen !== 'quick') {
      const t = TRAIL[tl]!;
      const tag = [t.twins ? S.twins : '', t.swap ? S.swaps : ''].filter(Boolean).join(' · ');
      if (tag) text(g, tag, W / 2, 42, '700 11px system-ui, sans-serif', '#fcd34d');
    }

    for (let i = 0; i < st.deck.length; i++) {
      const r = rect(i);
      // A swapping pair slides across to trade places, arcing apart.
      if (swapFx && (i === swapFx.a || i === swapFx.b)) {
        const other = rect(i === swapFx.a ? swapFx.b : swapFx.a);
        const k = 1 - swapFx.t;
        const e = k * k * (3 - 2 * k);
        r.x = r.x + (other.x - r.x) * e;
        r.y = r.y + (other.y - r.y) * e - Math.sin(e * Math.PI) * 30 * (i === swapFx.a ? 1 : -1);
      }
      const f = face[i] ?? 0;
      const sx = Math.abs(Math.cos(f * Math.PI));
      const lift = Math.sin((pop[i] ?? 0) * Math.PI) * 8;
      const cx = r.x + r.w / 2;
      const cy = r.y + r.h / 2 - lift;
      g.save();
      g.translate(cx, cy);
      g.scale(Math.max(0.02, sx), 1);
      g.fillStyle = 'rgba(0,0,0,0.25)';
      g.beginPath();
      g.roundRect(-r.w / 2 + 2, -r.h / 2 + 4, r.w, r.h, 12);
      g.fill();
      const up = f > 0.5;
      g.fillStyle = up ? (st.matched[i] ? '#e8f7f1' : '#f8fafc') : '#3b5bdb';
      g.beginPath();
      g.roundRect(-r.w / 2, -r.h / 2, r.w, r.h, 12);
      g.fill();
      if (up) {
        const v = st.deck[i]!;
        const shape = SHAPES[shapeOf(v)]!;
        drawShape(g, shape, 0, 0, Math.min(r.w, r.h) * 0.66, isTwin(v) ? TWIN_COLOURS[shapeOf(v)] : undefined);
        if (isTwin(v)) {
          // Twins also carry a small mark, so colour isn't the only clue.
          g.fillStyle = TWIN_COLOURS[shapeOf(v)]!;
          g.beginPath();
          g.arc(r.w / 2 - 10, -r.h / 2 + 10, 4, 0, Math.PI * 2);
          g.fill();
        }
        if (st.matched[i]) {
          g.strokeStyle = '#34d399';
          g.lineWidth = 3;
          g.beginPath();
          g.roundRect(-r.w / 2 + 1.5, -r.h / 2 + 1.5, r.w - 3, r.h - 3, 11);
          g.stroke();
        }
      } else {
        const gr = g.createLinearGradient(0, -r.h / 2, 0, r.h / 2);
        gr.addColorStop(0, '#4c6ef5');
        gr.addColorStop(1, '#364fc7');
        g.fillStyle = gr;
        g.beginPath();
        g.roundRect(-r.w / 2, -r.h / 2, r.w, r.h, 12);
        g.fill();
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
      if (showCursor && i === cursor && !done) {
        g.strokeStyle = palette.amber;
        g.lineWidth = 3;
        g.beginPath();
        g.roundRect(r.x - 4, r.y - 4, r.w + 8, r.h + 8, 14);
        g.stroke();
      }
    }
    for (const p of sparks) {
      g.globalAlpha = Math.min(1, p.life * 2);
      g.fillStyle = p.col;
      g.beginPath();
      g.arc(p.x, p.y, 3, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
  };

  const renderMenu = (g: CanvasRenderingContext2D) => {
    table(g);
    // A fan of cards over the title.
    for (let k = 0; k < 5; k++) {
      g.save();
      g.translate(W / 2 + (k - 2) * 34, 120 + Math.abs(k - 2) * 6);
      g.rotate((k - 2) * 0.18 + (ctx.settings.reducedMotion ? 0 : Math.sin(time * 1.5 + k) * 0.03));
      g.fillStyle = '#f8fafc';
      g.beginPath();
      g.roundRect(-28, -38, 56, 76, 10);
      g.fill();
      drawShape(g, SHAPES[k * 2]!, 0, 0, 36);
      g.restore();
    }
    text(g, S.title, W / 2, 210, '900 32px Georgia, serif', '#fef3c7');
    button(g, 60, 250, W - 120, 56, S.trail(totalStars(), TRAIL.length * 3), '#7c3aed', openMap);
    text(g, S.trailHint, W / 2, 322, '600 12px system-ui, sans-serif', '#ddd6fe', 'center', W - 30);
    button(g, 60, 350, W - 120, 52, S.quick, '#2563eb', startQuick);
    text(g, S.quickHint, W / 2, 418, '600 12px system-ui, sans-serif', '#bfdbfe', 'center', W - 30);
  };

  const renderMap = (g: CanvasRenderingContext2D) => {
    table(g);
    text(g, S.trailTitle, W / 2, 34, '900 24px Georgia, serif', '#fef3c7');
    text(g, `★ ${totalStars()} / ${TRAIL.length * 3}`, W / 2, 62, '800 14px system-ui, sans-serif', '#fde047');
    const top = unlocked();
    // A winding trail of stepping stones.
    for (let i = 0; i < TRAIL.length; i++) {
      const row = Math.floor(i / 3);
      const col = row % 2 ? 2 - (i % 3) : i % 3;
      const x = 40 + col * 108;
      const y = 86 + row * 86;
      const can = i <= top;
      g.fillStyle = can ? (stars[i] ? '#fef3c7' : '#f8fafc') : 'rgba(255,255,255,0.08)';
      g.beginPath();
      g.roundRect(x, y, 72, 72, 16);
      g.fill();
      if (showCursor && hits.length === focus) {
        g.strokeStyle = palette.amber;
        g.lineWidth = 3;
        g.stroke();
      }
      if (can) {
        drawShape(g, SHAPES[i % SHAPES.length]!, x + 36, y + 30, 30, TRAIL[i]!.twins ? TWIN_COLOURS[i % 10] : undefined);
        text(g, `${i + 1}`, x + 12, y + 12, '900 12px system-ui, sans-serif', '#334155');
        for (let k = 0; k < 3; k++) text(g, '★', x + 22 + k * 14, y + 60, '900 13px system-ui, sans-serif', k < stars[i]! ? '#f59e0b' : 'rgba(51,65,85,0.2)');
      } else text(g, '🔒', x + 36, y + 36, '18px system-ui, sans-serif', '#fff');
      hits.push({ x, y, w: 72, h: 72, off: !can, on: () => startTrail(i) });
    }
    button(g, 120, H - 46, W - 240, 36, S.back, '#334155', () => {
      screen = 'menu';
      focus = 0;
    });
  };

  const renderCleared = (g: CanvasRenderingContext2D) => {
    renderBoard(g);
    g.fillStyle = 'rgba(11,21,48,0.82)';
    g.fillRect(0, 150, W, 270);
    const pairs = st.deck.length / 2;
    const n = trailStars(pairs, st.turns);
    text(g, S.cleared, W / 2, 186, '900 28px Georgia, serif', '#fef3c7');
    for (let k = 0; k < 3; k++) text(g, '★', W / 2 + (k - 1) * 44, 230, '900 36px system-ui, sans-serif', k < n ? '#fde047' : 'rgba(255,255,255,0.2)');
    text(g, S.trailTurns(st.turns, trailPar(pairs)), W / 2, 266, '700 14px system-ui, sans-serif', '#e2e8f0');
    if (tl + 1 < TRAIL.length) button(g, 70, 288, W - 140, 46, S.next, '#16a34a', () => startTrail(tl + 1));
    else button(g, 70, 288, W - 140, 46, S.again, '#16a34a', () => startTrail(tl));
    button(g, 70, 346, W - 140, 40, S.map, '#334155', openMap);
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    hits = [];
    if (screen === 'menu') renderMenu(g);
    else if (screen === 'map') renderMap(g);
    else if (screen === 'cleared') renderCleared(g);
    else renderBoard(g);
    g.textBaseline = 'alphabetic';
  };

  const loop = createLoop(update, render);

  const begin = (deck: number[]) => {
    st = newState(deck);
    face = st.deck.map(() => 0);
    pop = st.deck.map(() => 0);
    showT = 0;
    cursor = 0;
    done = false;
    doneT = 0;
    score = 0;
    swapFx = null;
    sparks = [];
    ctx.onScore(0);
  };
  const startQuick = () => {
    lastMode = 'quick';
    screen = 'quick';
    const v = ctx.variant();
    level = v === 'easy' || v === 'hard' ? v : 'normal';
    const { cols, rows } = LAYOUT[level];
    begin(deal((cols * rows) / 2, rng));
    status();
  };
  const startTrail = (i: number) => {
    lastMode = 'trail';
    tl = i;
    screen = 'trail';
    begin(dealTrail(TRAIL[i]!, rng));
    status();
  };
  const openMap = () => {
    lastMode = 'trail';
    screen = 'map';
    focus = unlocked();
    status();
  };

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    if (!restored) {
      restored = true;
      const saved = readJSON<{ stars?: number[] } | null>(KEY, null);
      if (saved && Array.isArray(saved.stars)) saved.stars.forEach((v, i) => i < TRAIL.length && (stars[i] = Math.max(0, Math.min(3, v | 0))));
    }
    showCursor = false;
    // Play again goes straight back to the mode you were playing.
    if (lastMode === 'quick') startQuick();
    else if (lastMode === 'trail') openMap();
    else {
      screen = 'menu';
      focus = 0;
      ctx.onScore(0);
      status();
    }
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    Object.assign(window, { __memory: () => st, __memoryTrail: () => ({ stars, startTrail, startQuick }) });
  }

  const onBoard = () => (screen === 'quick' || screen === 'trail') && !done;

  return {
    start: () => loop.start(),
    pause: () => loop.stop(),
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (!loop.running) return;
      if (a.type === 'pointer') {
        if (a.phase !== 'down') return;
        showCursor = false;
        if (onBoard()) {
          for (let i = 0; i < st.deck.length; i++) {
            const r = rect(i);
            if (a.x >= r.x && a.x <= r.x + r.w && a.y >= r.y && a.y <= r.y + r.h) {
              cursor = i;
              return tap(i);
            }
          }
          return;
        }
        for (let i = hits.length - 1; i >= 0; i--) {
          const h = hits[i]!;
          if (a.x >= h.x && a.x <= h.x + h.w && a.y >= h.y && a.y <= h.y + h.h) {
            if (!h.off) h.on();
            return;
          }
        }
        return;
      }
      if (onBoard()) {
        if (a.type === 'direction' && a.pressed) {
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
        return;
      }
      if (a.type === 'direction' && a.pressed) {
        showCursor = true;
        const n = Math.max(1, hits.length);
        const back = a.dir === 'up' || a.dir === 'left';
        focus = (focus + (back ? n - 1 : 1)) % n;
      } else if (a.type === 'primary') {
        showCursor = true;
        const h = hits[Math.min(Math.max(0, focus), hits.length - 1)];
        if (h && !h.off) h.on();
      }
    },
    dispose: () => loop.stop(),
  };
}
