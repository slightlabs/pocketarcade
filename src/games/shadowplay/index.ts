import type { Game as GameApi, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { STRINGS } from './strings';
import { clampPiece, FIGURES, GOAL, LEVELS, newCareer, outline, overlap, raster, score, SIZES, startPieces, starsFor, unlockedTo, WALL, type Career, type Piece } from './logic';

export const W = 360;
export const H = 640;
const KEY = 'shadowplay:career';
const WX = 30;
const WY = 74;
const LAMP = { x: 180, y: 590 };
const STAGE_TOP = 392;
const CARD = ['#f97316', '#eab308', '#22c55e', '#06b6d4', '#a855f7'];

type Screen = 'map' | 'stage';

export default function createShadowplay(ctx: GameContext): GameApi {
  let S = pickStrings(STRINGS, ctx.locale());
  let c: Career = newCareer();
  let screen: Screen = 'map';
  let level = 0;
  let pieces: Piece[] = [];
  let target: Uint8Array = new Uint8Array();
  let match = 0;
  let sel = 0;
  let peeked = false;
  let peekT = -10;
  let solved = false;
  let solvedT = 0;
  let drag: { x: number; y: number; px: number; py: number } | null = null;
  let time = 0;
  let hits: { x: number; y: number; w: number; h: number; on: () => void; off?: boolean }[] = [];
  let focus = 0;
  let kb = false;
  let ended = false;
  let lastStatus = '';
  let restored = false;
  const rm = () => ctx.settings.reducedMotion;
  const snd = () => ctx.settings.sound;
  const save = () => {
    if (!ended) writeJSON(KEY, c);
  };
  const stars = () => c.stars.reduce((a, b) => a + b, 0);
  const status = () => {
    ctx.onScore(score(c));
    const s = S.status(stars(), c.stars.filter((x) => x > 0).length);
    if (s !== lastStatus) {
      lastStatus = s;
      ctx.onStatus?.(s);
    }
  };
  const text = (t: CanvasRenderingContext2D, s: string, x: number, y: number, font: string, col: string, align: CanvasTextAlign = 'left', max?: number) => {
    t.font = font;
    t.fillStyle = col;
    t.textAlign = align;
    t.textBaseline = 'middle';
    t.fillText(s, x, y, max);
  };
  const button = (t: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, label: string, col: string, on: () => void, off = false) => {
    t.globalAlpha = off ? 0.35 : 1;
    t.fillStyle = col;
    roundRectPath(t, x, y, w, h, 10);
    t.fill();
    if (kb && hits.length === focus) {
      t.strokeStyle = '#fff';
      t.lineWidth = 3;
      t.stroke();
    }
    text(t, label, x + w / 2, y + h / 2 + 1, '800 12px system-ui, sans-serif', '#fff', 'center', w - 6);
    t.globalAlpha = 1;
    hits.push({ x, y, w, h, on, off });
  };
  const path = (t: CanvasRenderingContext2D, poly: [number, number][], ox: number, oy: number, k = 1) => {
    t.beginPath();
    poly.forEach(([x, y], i) => (i ? t.lineTo(ox + x * k, oy + y * k) : t.moveTo(ox + x * k, oy + y * k)));
    t.closePath();
  };
  const remeasure = () => {
    match = overlap(raster(pieces), target);
    if (!solved && match >= GOAL) {
      solved = true;
      solvedT = time;
      c.stars[level] = Math.max(c.stars[level]!, starsFor(peeked));
      save();
      focus = 0;
      haptic(ctx.settings.vibration, [20, 40, 20]);
      for (let k = 0; k < 5; k++) beep(snd(), 392 * 2 ** (k / 5), 170, 'sine', 0.05);
    }
  };

  /** Where a piece's cut-out sits on the stage between the lamp and the wall. */
  const cutout = (p: Piece) => {
    const k = p.size / (SIZES.length - 1); // 0 = at the wall, 1 = at the lamp
    const y = STAGE_TOP + 20 + k * 130;
    const x = LAMP.x + (WX + p.x - LAMP.x) * (1 - k * 0.75);
    return { x, y, scale: 0.35 + (1 - k) * 0.15 };
  };

  const renderStage = (t: CanvasRenderingContext2D) => {
    const f = FIGURES[level]!;
    t.fillStyle = '#1c1210';
    t.fillRect(0, 0, W, H);
    // The wall, lit by the lamp.
    const g = t.createRadialGradient(WX + WALL / 2, WY + WALL * 0.7, 20, WX + WALL / 2, WY + WALL / 2, WALL * 0.85);
    g.addColorStop(0, '#fde68a');
    g.addColorStop(0.6, '#f59e0b');
    g.addColorStop(1, '#78350f');
    t.fillStyle = g;
    t.fillRect(WX, WY, WALL, WALL);
    // Plaster texture.
    t.fillStyle = 'rgba(120,53,15,0.06)';
    for (let k = 0; k < 70; k++) t.fillRect(WX + ((k * 97) % WALL), WY + ((k * 61) % WALL), 3, 2);
    t.save();
    t.beginPath();
    t.rect(WX, WY, WALL, WALL);
    t.clip();
    // Peek: the outline of the figure, chalked faintly.
    if (time - peekT < 2.2 || solved) {
      t.strokeStyle = solved ? 'rgba(255,255,255,0.5)' : `rgba(255,255,255,${Math.min(0.8, 2.2 - (time - peekT))})`;
      t.lineWidth = 2;
      t.setLineDash([6, 5]);
      for (const p of f.pieces) {
        path(t, outline(p), WX, WY);
        t.stroke();
      }
      t.setLineDash([]);
    }
    // Shadows: softer the nearer the lamp.
    // Shadows: a soft penumbra that widens the nearer the piece is to the lamp, then the solid core.
    pieces.forEach((p) => {
      const soft = rm() ? 0 : 1 + p.size * 1.4;
      path(t, outline(p), WX, WY);
      if (soft) {
        t.strokeStyle = 'rgba(28,18,16,0.35)';
        t.lineJoin = 'round';
        t.lineWidth = soft * 2;
        t.stroke();
      }
      t.fillStyle = 'rgba(28,18,16,0.93)';
      t.fill();
    });
    const sp = pieces[sel];
    if (sp && !solved) {
      t.strokeStyle = 'rgba(255,255,255,0.85)';
      t.lineWidth = 1.5;
      t.setLineDash([3, 3]);
      path(t, outline(sp), WX, WY);
      t.stroke();
      t.setLineDash([]);
    }
    t.restore();
    t.strokeStyle = '#451a03';
    t.lineWidth = 4;
    t.strokeRect(WX - 2, WY - 2, WALL + 4, WALL + 4);
    // Target card and match meter.
    t.fillStyle = '#fef3c7';
    roundRectPath(t, 10, 8, 58, 58, 8);
    t.fill();
    t.fillStyle = '#292524';
    for (const p of f.pieces) {
      path(t, outline(p), 10 + 4, 8 + 4, 50 / WALL);
      t.fill();
    }
    text(t, S.make(S.names[f.name]!), 78, 24, '900 15px Georgia, serif', '#fde68a', 'left', 220);
    text(t, S.match(Math.round(match * 100)), 78, 46, '800 12px system-ui, sans-serif', match >= GOAL ? '#86efac' : '#fcd34d');
    t.fillStyle = 'rgba(255,255,255,0.15)';
    t.fillRect(170, 41, 110, 10);
    t.fillStyle = match >= GOAL ? '#22c55e' : '#f59e0b';
    t.fillRect(170, 41, 110 * Math.min(1, match / GOAL), 10);
    button(t, W - 44, 8, 36, 30, '☰', '#57534e', () => {
      screen = 'map';
      focus = 0;
    });
    // The stage: lamp, light cone and the cut-outs on sticks.
    const floor = t.createLinearGradient(0, STAGE_TOP, 0, H);
    floor.addColorStop(0, '#2a1a12');
    floor.addColorStop(1, '#120a08');
    t.fillStyle = floor;
    t.fillRect(0, STAGE_TOP, W, H - STAGE_TOP);
    t.fillStyle = 'rgba(253,230,138,0.07)';
    t.beginPath();
    t.moveTo(LAMP.x, LAMP.y);
    t.lineTo(WX, STAGE_TOP);
    t.lineTo(WX + WALL, STAGE_TOP);
    t.fill();
    const order = pieces.map((p, i) => ({ p, i, cut: cutout(p) })).sort((a, b) => a.cut.y - b.cut.y);
    for (const { p, i, cut } of order) {
      const poly = outline({ ...p, x: 0, y: 0 });
      t.strokeStyle = '#78350f';
      t.lineWidth = 2;
      t.beginPath();
      t.moveTo(cut.x, cut.y);
      t.lineTo(cut.x, cut.y + 34);
      t.stroke();
      t.fillStyle = CARD[i % CARD.length]!;
      path(t, poly, cut.x, cut.y, cut.scale);
      t.fill();
      if (i === sel && !solved) {
        t.strokeStyle = '#fff';
        t.lineWidth = 2;
        t.stroke();
      }
      hits.push({ x: cut.x - 24, y: cut.y - 24, w: 48, h: 60, on: () => (sel = i) });
    }
    const lg = t.createRadialGradient(LAMP.x, LAMP.y, 2, LAMP.x, LAMP.y, 40);
    lg.addColorStop(0, '#fffbeb');
    lg.addColorStop(1, 'rgba(253,230,138,0)');
    t.fillStyle = lg;
    t.fillRect(LAMP.x - 40, LAMP.y - 40, 80, 80);
    t.fillStyle = '#44403c';
    t.fillRect(LAMP.x - 12, LAMP.y + 6, 24, 14);
    if (level < 2 && !solved) text(t, S.hint, W / 2, STAGE_TOP + 8, '700 10px system-ui, sans-serif', '#fde68a', 'center', W - 12);
    // Controls.
    const bw = (W - 30) / 4;
    const by = H - 46;
    const has = !!pieces[sel] && !solved;
    button(t, 6, by, bw, 40, S.rotate, '#9a3412', () => tweak(0, 1), !has);
    button(t, 12 + bw, by, bw, 40, S.farther, '#57534e', () => tweak(-1, 0), !has || pieces[sel]!.size <= 0);
    button(t, 18 + bw * 2, by, bw, 40, S.nearer, '#b45309', () => tweak(1, 0), !has || pieces[sel]!.size >= SIZES.length - 1);
    button(t, 24 + bw * 3, by, bw, 40, S.peek, '#44403c', () => {
      peekT = time;
      peeked = true;
    }, solved);
    if (solved) renderSolved(t);
  };

  const renderSolved = (t: CanvasRenderingContext2D) => {
    if (time - solvedT < 0.8 && !rm()) return;
    hits = [];
    t.fillStyle = 'rgba(28,18,16,0.82)';
    t.fillRect(0, 380, W, 260);
    text(t, S.solved, W / 2, 418, '900 26px Georgia, serif', '#fde68a', 'center');
    const st = starsFor(peeked);
    for (let k = 0; k < 3; k++) text(t, '★', W / 2 + (k - 1) * 40, 462, '900 32px system-ui, sans-serif', k < st ? '#facc15' : 'rgba(255,255,255,0.2)', 'center');
    if (peeked) text(t, S.peeked, W / 2, 494, '700 11px system-ui, sans-serif', '#d6d3d1', 'center');
    if (level + 1 < LEVELS) button(t, 70, 514, W - 140, 44, S.next, '#16a34a', () => open(level + 1));
    button(t, 70, 566, W - 140, 38, S.map, '#57534e', () => {
      screen = 'map';
      focus = 0;
    });
  };

  const renderMap = (t: CanvasRenderingContext2D) => {
    t.fillStyle = '#1c1210';
    t.fillRect(0, 0, W, H);
    const g = t.createRadialGradient(W / 2, 90, 10, W / 2, 90, 200);
    g.addColorStop(0, 'rgba(253,230,138,0.45)');
    g.addColorStop(1, 'rgba(253,230,138,0)');
    t.fillStyle = g;
    t.fillRect(0, 0, W, 300);
    // A hand-shadow rabbit on the title.
    t.fillStyle = '#0c0706';
    const bob = rm() ? 0 : Math.sin(time * 2) * 3;
    t.beginPath();
    t.ellipse(W / 2, 74 + bob, 34, 22, 0, 0, Math.PI * 2);
    t.fill();
    t.beginPath();
    t.ellipse(W / 2 - 14, 42 + bob, 7, 24, -0.25, 0, Math.PI * 2);
    t.fill();
    t.beginPath();
    t.ellipse(W / 2 + 8, 40 + bob, 7, 26, 0.2, 0, Math.PI * 2);
    t.fill();
    t.beginPath();
    t.ellipse(W / 2 + 34, 82 + bob, 14, 10, 0.5, 0, Math.PI * 2);
    t.fill();
    text(t, S.title, W / 2, 124, '900 28px Georgia, serif', '#fde68a', 'center');
    text(t, S.subtitle, W / 2, 148, '700 12px system-ui, sans-serif', '#fcd34d', 'center');
    text(t, `★ ${stars()}`, W / 2, 170, '800 13px system-ui, sans-serif', '#facc15', 'center');
    const open_ = unlockedTo(c);
    for (let i = 0; i < LEVELS; i++) {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const x = 18 + col * 82;
      const y = 190 + row * 70;
      const can = i <= open_;
      t.fillStyle = can ? '#fef3c7' : 'rgba(255,255,255,0.06)';
      roundRectPath(t, x, y, 76, 64, 8);
      t.fill();
      if (kb && hits.length === focus) {
        t.strokeStyle = '#facc15';
        t.lineWidth = 3;
        t.stroke();
      }
      if (can) {
        t.fillStyle = c.stars[i] ? '#292524' : 'rgba(41,37,36,0.35)';
        for (const p of FIGURES[i]!.pieces) {
          path(t, outline(p), x + 12, y + 2, 44 / WALL);
          t.fill();
        }
        for (let k = 0; k < 3; k++) text(t, '★', x + 62, y + 12 + k * 13, '900 10px system-ui, sans-serif', k < c.stars[i]! ? '#d97706' : 'rgba(41,37,36,0.15)', 'center');
      } else text(t, '🔒', x + 38, y + 32, '16px system-ui, sans-serif', '#78716c', 'center');
      hits.push({ x, y, w: 76, h: 64, off: !can, on: () => open(i) });
    }
    if (stars() > 0) button(t, 120, H - 40, W - 240, 30, S.finish, '#57534e', finish);
  };

  const render = () => {
    const t = prepareContext(ctx.canvas, W, H);
    if (!t) return;
    hits = [];
    if (screen === 'map') renderMap(t);
    else renderStage(t);
  };

  const open = (i: number) => {
    level = i;
    const f = FIGURES[i]!;
    pieces = startPieces(f);
    target = raster(f.pieces);
    sel = 0;
    peeked = false;
    peekT = -10;
    solved = false;
    screen = 'stage';
    focus = -1;
    remeasure();
  };
  const tweak = (ds: number, dr: number) => {
    const p = pieces[sel];
    if (!p || solved) return;
    p.size += ds;
    p.rot += dr;
    clampPiece(p);
    beep(snd(), dr ? 500 : 300 + p.size * 60, 40, 'triangle', 0.03);
    remeasure();
  };
  const move = (dx: number, dy: number) => {
    const p = pieces[sel];
    if (!p || solved) return;
    p.x += dx;
    p.y += dy;
    clampPiece(p);
    remeasure();
  };

  const finish = () => {
    if (ended) return;
    ended = true;
    writeJSON(KEY, c);
    ctx.onShareText?.(S.share(stars(), c.stars.filter((x) => x > 0).length));
    loop.stop();
    render();
    ctx.onGameOver(score(c));
  };

  const update = (dt: number) => {
    time += dt;
    status();
  };
  const loop = createLoop(update, render, 1 / 60);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    if (!restored) {
      const saved = readJSON<Career | null>(KEY, null);
      if (saved && Array.isArray(saved.stars)) {
        c = newCareer();
        saved.stars.forEach((v, i) => i < LEVELS && (c.stars[i] = Math.max(0, Math.min(3, v | 0))));
      }
    }
    restored = true;
    screen = 'map';
    ended = false;
    lastStatus = '';
    focus = 0;
    status();
    render();
  };
  reset();
  if (import.meta.env.DEV) Object.assign(window, { __shadow: () => ({ c, pieces, level, remeasure }) });

  /** Is a wall point inside a piece's shadow? Topmost first. */
  const pick = (x: number, y: number) => {
    for (let i = pieces.length - 1; i >= 0; i--) {
      const poly = outline(pieces[i]!);
      let hit = false;
      for (let a = 0, b = poly.length - 1; a < poly.length; b = a++) {
        const [xa, ya] = poly[a]!;
        const [xb, yb] = poly[b]!;
        if (ya > y !== yb > y && x < ((xb - xa) * (y - ya)) / (yb - ya) + xa) hit = !hit;
      }
      if (hit) return i;
    }
    return -1;
  };

  return {
    start: () => loop.start(),
    pause: () => {
      loop.stop();
      drag = null;
      save();
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (!loop.running || ended) return;
      const playing = screen === 'stage' && !solved;
      if (a.type === 'pointer') {
        kb = false;
        if (a.phase === 'down') {
          const inWall = a.x >= WX && a.x <= WX + WALL && a.y >= WY && a.y <= WY + WALL;
          if (playing && inWall) {
            const i = pick(a.x - WX, a.y - WY);
            if (i >= 0) sel = i;
            const p = pieces[sel];
            if (p) drag = { x: a.x, y: a.y, px: p.x, py: p.y };
            return;
          }
          for (let i = hits.length - 1; i >= 0; i--) {
            const h = hits[i]!;
            if (a.x >= h.x && a.x <= h.x + h.w && a.y >= h.y && a.y <= h.y + h.h) {
              if (!h.off) h.on();
              return;
            }
          }
        } else if (a.phase === 'move' && drag) {
          const p = pieces[sel];
          if (p) {
            p.x = drag.px + (a.x - drag.x);
            p.y = drag.py + (a.y - drag.y);
          }
        } else if (a.phase === 'up' && drag) {
          const p = pieces[sel];
          if (p) clampPiece(p);
          drag = null;
          remeasure();
        }
        return;
      }
      kb = true;
      if (playing) {
        if (a.type === 'direction' && a.pressed) {
          const d = 12;
          move(a.dir === 'left' ? -d : a.dir === 'right' ? d : 0, a.dir === 'up' ? -d : a.dir === 'down' ? d : 0);
        } else if (a.type === 'primary') tweak(0, 1);
        else if (a.type === 'key') tweak(a.key === 'e' ? 1 : -1, 0);
        else if (a.type === 'digit' && a.value >= 1 && a.value <= pieces.length) sel = a.value - 1;
        return;
      }
      if (a.type === 'direction' && a.pressed) {
        const n = Math.max(1, hits.length);
        focus = (focus + (a.dir === 'up' || a.dir === 'left' ? n - 1 : 1)) % n;
      } else if (a.type === 'primary') {
        const h = hits[Math.min(Math.max(0, focus), hits.length - 1)];
        if (h && !h.off) h.on();
      }
    },
    dispose: () => {
      loop.stop();
      save();
    },
  };
}
