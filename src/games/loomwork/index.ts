import type { Game as GameApi, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { createRng } from '../shared/math';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { STRINGS } from './strings';
import { CHAPTERS, cloth, LEVEL_COUNT, levelAt, levelSeed, matches, PER_CHAPTER, progress, shows, startDraft, starsFor, type Draft, type Level } from './logic';

export const W = 360;
export const H = 640;
const KEY = 'loomwork:career';
const BG = '#2b1d14';

type Screen = 'menu' | 'play';
type Zone = 'thread' | 'lift';

export default function createLoomwork(ctx: GameContext): GameApi {
  let S = pickStrings(STRINGS, ctx.locale());
  const stars: number[] = new Array(LEVEL_COUNT).fill(0);
  const levels: Level[] = Array.from({ length: LEVEL_COUNT }, (_, n) => levelAt(n, createRng(levelSeed(n))));
  let screen: Screen = 'menu';
  let n = 0;
  let lv: Level = levels[0]!;
  let d: Draft = startDraft(lv);
  let tips = 0;
  let solved = false;
  let solvedT = 0;
  let paint: { zone: Zone; value: number | boolean } | null = null;
  let cur = { zone: 'lift' as Zone, c: 0, r: 0 };
  let time = 0;
  let hits: { x: number; y: number; w: number; h: number; on: () => void; off?: boolean }[] = [];
  let focus = 0;
  let kb = false;
  let ended = false;
  let lastStatus = '';
  let restored = false;
  const rm = () => ctx.settings.reducedMotion;
  const snd = () => ctx.settings.sound;
  const total = () => stars.reduce((a, b) => a + b, 0);
  const done = () => stars.filter((s) => s > 0).length;
  const unlocked = () => {
    const i = stars.findIndex((s) => s === 0);
    return i < 0 ? LEVEL_COUNT - 1 : i;
  };
  const save = () => {
    if (!ended) writeJSON(KEY, { stars });
  };
  const status = () => {
    ctx.onScore(total() * 100);
    const s = S.status(total(), done());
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
    text(t, label, x + w / 2, y + h / 2 + 1, '800 13px system-ui, sans-serif', '#fff', 'center', w - 6);
    t.globalAlpha = 1;
    hits.push({ x, y, w, h, on, off });
  };

  /** Draft layout: threading on top, cloth below it, lifts to its right, the pattern in the corner. */
  const layout = () => {
    const cs = Math.min(30, Math.floor((W - 32) / (lv.cols + lv.shafts)));
    const gap = 8;
    const w = cs * (lv.cols + lv.shafts) + gap;
    const x0 = Math.round((W - w) / 2);
    const y0 = 70;
    return { cs, gap, x0, y0, cy: y0 + lv.shafts * cs + gap, lx: x0 + lv.cols * cs + gap };
  };

  /** One crossing: the thread on top drawn as a rounded float, the other peeking at the ends. */
  const crossing = (t: CanvasRenderingContext2D, x: number, y: number, s: number, warpUp: boolean, col: string, under: string) => {
    t.fillStyle = under;
    t.fillRect(x, y, s, s);
    t.fillStyle = col;
    const p = Math.max(1, s * 0.1);
    if (warpUp) roundRectPath(t, x + p, y, s - p * 2, s, s * 0.3);
    else roundRectPath(t, x, y + p, s, s - p * 2, s * 0.3);
    t.fill();
    if (s >= 8) {
      t.fillStyle = 'rgba(255,255,255,0.16)';
      if (warpUp) t.fillRect(x + s * 0.3, y + 1, s * 0.12, s - 2);
      else t.fillRect(x + 1, y + s * 0.3, s - 2, s * 0.12);
    }
  };
  const drawCloth = (t: CanvasRenderingContext2D, level: Level, draft: Draft, x: number, y: number, s: number) => {
    for (let r = 0; r < level.rows; r++) {
      for (let c = 0; c < level.cols; c++) {
        const up = !!draft.lifts[r]![draft.threading[c]!];
        crossing(t, x + c * s, y + r * s, s, up, shows(level, draft, r, c), up ? level.weft[r]! : level.warp[c]!);
      }
    }
  };

  const renderPlay = (t: CanvasRenderingContext2D) => {
    t.fillStyle = BG;
    t.fillRect(0, 0, W, H);
    // Wood grain.
    t.strokeStyle = 'rgba(0,0,0,0.18)';
    t.lineWidth = 1;
    for (let k = 0; k < 14; k++) {
      t.beginPath();
      t.moveTo(0, 30 + k * 46);
      t.bezierCurveTo(120, 20 + k * 46, 240, 44 + k * 46, W, 28 + k * 46);
      t.stroke();
    }
    const ch = CHAPTERS[Math.floor(n / PER_CHAPTER)]!;
    const L = layout();
    const { cs, x0, y0, cy, lx } = L;
    text(t, S.levelName(S.chapters[ch.name]!, (n % PER_CHAPTER) + 1), 12, 20, '900 17px Georgia, serif', '#fde68a', 'left', 250);
    const pr = progress(lv, d);
    text(t, S.match(Math.round(pr * 100)), 12, 44, '800 12px system-ui, sans-serif', pr === 1 ? '#86efac' : '#fcd34d');
    t.fillStyle = 'rgba(255,255,255,0.12)';
    t.fillRect(100, 40, 120, 8);
    t.fillStyle = pr === 1 ? '#22c55e' : '#d97706';
    t.fillRect(100, 40, 120 * pr, 8);
    for (let k = 0; k < 3; k++) text(t, '★', 250 + k * 15, 44, '900 13px system-ui, sans-serif', k < stars[n]! ? '#facc15' : 'rgba(255,255,255,0.2)', 'center');
    button(t, W - 48, 8, 40, 32, '☰', 'rgba(0,0,0,0.35)', toMenu);

    const lockT = lv.given === 'threading';
    const lockL = lv.given === 'lifts';
    // Threading: a row per shaft, shaft 1 at the bottom.
    t.fillStyle = lockT ? 'rgba(255,255,255,0.08)' : '#f5ecd7';
    t.fillRect(x0, y0, lv.cols * cs, lv.shafts * cs);
    for (let c = 0; c < lv.cols; c++) {
      for (let s = 0; s < lv.shafts; s++) {
        const x = x0 + c * cs;
        const y = y0 + (lv.shafts - 1 - s) * cs;
        t.strokeStyle = lockT ? 'rgba(255,255,255,0.15)' : '#c9b48a';
        t.lineWidth = 1;
        t.strokeRect(x + 0.5, y + 0.5, cs - 1, cs - 1);
        if (d.threading[c] === s) {
          t.fillStyle = lockT ? '#a8a29e' : '#292524';
          t.fillRect(x + 3, y + 3, cs - 6, cs - 6);
        }
      }
      // The warp's colour, as a thread running down into the cloth.
      t.fillStyle = lv.warp[c]!;
      t.fillRect(x0 + c * cs + cs * 0.35, y0 - 8, cs * 0.3, 6);
    }
    // Lifts: a column per shaft beside each row.
    t.fillStyle = lockL ? 'rgba(255,255,255,0.08)' : '#f5ecd7';
    t.fillRect(lx, cy, lv.shafts * cs, lv.rows * cs);
    for (let r = 0; r < lv.rows; r++) {
      for (let s = 0; s < lv.shafts; s++) {
        const x = lx + s * cs;
        const y = cy + r * cs;
        t.strokeStyle = lockL ? 'rgba(255,255,255,0.15)' : '#c9b48a';
        t.lineWidth = 1;
        t.strokeRect(x + 0.5, y + 0.5, cs - 1, cs - 1);
        if (d.lifts[r]![s]) {
          t.fillStyle = lockL ? '#a8a29e' : '#292524';
          t.beginPath();
          t.arc(x + cs / 2, y + cs / 2, cs * 0.32, 0, Math.PI * 2);
          t.fill();
        }
      }
      t.fillStyle = lv.weft[r]!;
      t.fillRect(lx + lv.shafts * cs + 2, cy + r * cs + cs * 0.35, 6, cs * 0.3);
    }
    // The cloth being woven, and the pattern to match.
    drawCloth(t, lv, d, x0, cy, cs);
    t.strokeStyle = solved ? '#86efac' : '#000';
    t.lineWidth = 2;
    t.strokeRect(x0 - 1, cy - 1, lv.cols * cs + 2, lv.rows * cs + 2);
    const ts = (lv.shafts * cs - 14) / Math.max(lv.rows, lv.cols);
    text(t, S.target, lx + (lv.shafts * cs) / 2, y0 + 4, '800 9px system-ui, sans-serif', '#fde68a', 'center');
    drawCloth(t, lv, lv.answer, lx + (lv.shafts * cs - ts * lv.cols) / 2, y0 + 12, ts);
    // Keyboard cursor.
    if (kb && !solved) {
      const x = cur.zone === 'thread' ? x0 + cur.c * cs : lx + cur.c * cs;
      const y = cur.zone === 'thread' ? y0 + (lv.shafts - 1 - cur.r) * cs : cy + cur.r * cs;
      t.strokeStyle = '#38bdf8';
      t.lineWidth = 3;
      t.strokeRect(x + 1, y + 1, cs - 2, cs - 2);
    }
    const below = cy + lv.rows * cs + 18;
    if (n % PER_CHAPTER === 0 && !solved) {
      t.font = '700 11px system-ui, sans-serif';
      wrap(t, S.intro[ch.name]!, W / 2, below, W - 30, 15, '#fef3c7');
    }
    const by = H - 58;
    const bw = (W - 30) / 2;
    button(t, 10, by, bw, 46, S.tip, '#a16207', tip, solved);
    button(t, 20 + bw, by, bw, 46, S.clear, '#57534e', clear, solved);
    if (solved) renderSolved(t);
  };
  const wrap = (t: CanvasRenderingContext2D, s: string, x: number, y: number, maxW: number, lh: number, col: string) => {
    const words = s.split(' ');
    let line = '';
    let yy = y;
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (t.measureText(test).width > maxW && line) {
        text(t, line, x, yy, t.font, col, 'center');
        line = w;
        yy += lh;
      } else line = test;
    }
    if (line) text(t, line, x, yy, t.font, col, 'center');
  };

  const renderSolved = (t: CanvasRenderingContext2D) => {
    if (time - solvedT < 0.9 && !rm()) return;
    hits = [];
    t.fillStyle = 'rgba(28,18,12,0.9)';
    roundRectPath(t, 24, H - 250, W - 48, 236, 18);
    t.fill();
    text(t, S.solved, W / 2, H - 216, '900 22px Georgia, serif', '#fde68a', 'center');
    const st = starsFor(tips);
    for (let k = 0; k < 3; k++) text(t, '★', W / 2 + (k - 1) * 44, H - 172, '900 34px system-ui, sans-serif', k < st ? '#facc15' : 'rgba(255,255,255,0.2)', 'center');
    if (tips) text(t, S.tips(tips), W / 2, H - 140, '700 11px system-ui, sans-serif', '#d6d3d1', 'center');
    if (n + 1 < LEVEL_COUNT) button(t, 60, H - 124, W - 120, 46, S.next, '#16a34a', () => open(n + 1));
    button(t, 60, H - 70, W - 120, 40, S.levels, '#57534e', toMenu);
  };

  const renderMenu = (t: CanvasRenderingContext2D) => {
    t.fillStyle = BG;
    t.fillRect(0, 0, W, H);
    // A strip of twill across the top, sliding slowly like cloth coming off the loom.
    const s = 10;
    const off = rm() ? 0 : Math.floor(time * 2) % 4;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 36; c++) {
        const up = (c + r + off) % 4 < 2;
        crossing(t, c * s, r * s, s, up, up ? '#b91c1c' : '#f5ecd7', up ? '#f5ecd7' : '#b91c1c');
      }
    }
    text(t, S.title, W / 2, 112, '900 30px Georgia, serif', '#fde68a', 'center');
    text(t, S.subtitle, W / 2, 138, '700 12px system-ui, sans-serif', '#fcd34d', 'center');
    text(t, `★ ${total()} / ${LEVEL_COUNT * 3}`, W / 2, 158, '800 13px system-ui, sans-serif', '#facc15', 'center');
    const open_ = unlocked();
    CHAPTERS.forEach((ch, ci) => {
      const y = 174 + ci * 82;
      text(t, S.chapters[ch.name]!, 14, y + 8, '800 12px system-ui, sans-serif', '#e7e5e4');
      for (let j = 0; j < PER_CHAPTER; j++) {
        const i = ci * PER_CHAPTER + j;
        const x = 14 + j * 67;
        const can = i <= open_;
        t.fillStyle = can ? '#f5ecd7' : 'rgba(255,255,255,0.06)';
        roundRectPath(t, x, y + 18, 60, 58, 8);
        t.fill();
        if (kb && hits.length === focus) {
          t.strokeStyle = '#38bdf8';
          t.lineWidth = 3;
          t.stroke();
        }
        if (can) {
          const L = levels[i]!;
          const k = 40 / Math.max(L.cols, L.rows);
          t.globalAlpha = stars[i] ? 1 : 0.45;
          drawCloth(t, L, L.answer, x + 10, y + 22, k);
          t.globalAlpha = 1;
          for (let q = 0; q < 3; q++) text(t, '★', x + 18 + q * 12, y + 69, '900 9px system-ui, sans-serif', q < stars[i]! ? '#d97706' : 'rgba(41,37,36,0.2)', 'center');
        } else text(t, '🔒', x + 30, y + 47, '14px system-ui, sans-serif', '#a8a29e', 'center');
        hits.push({ x, y: y + 18, w: 60, h: 58, off: !can, on: () => open(i) });
      }
    });
    if (total() > 0) button(t, 120, H - 40, W - 240, 30, S.finish, '#57534e', finish);
  };

  const render = () => {
    const t = prepareContext(ctx.canvas, W, H);
    if (!t) return;
    hits = [];
    if (screen === 'menu') renderMenu(t);
    else renderPlay(t);
  };

  const check = () => {
    if (solved || !matches(lv, d)) return;
    solved = true;
    solvedT = time;
    paint = null;
    stars[n] = Math.max(stars[n]!, starsFor(tips));
    save();
    focus = 0;
    haptic(ctx.settings.vibration, [20, 40, 20]);
    for (let k = 0; k < 5; k++) beep(snd(), 392 * 2 ** (k / 5), 170, 'sine', 0.05);
  };
  const setThread = (c: number, s: number) => {
    if (lv.given === 'threading' || d.threading[c] === s) return;
    d.threading[c] = s;
    beep(snd(), 300 + s * 70, 30, 'triangle', 0.03);
    check();
  };
  const setLift = (r: number, s: number, v: boolean) => {
    if (lv.given === 'lifts' || d.lifts[r]![s] === v) return;
    d.lifts[r]![s] = v;
    beep(snd(), v ? 520 : 360, 30, 'triangle', 0.03);
    check();
  };
  const open = (i: number) => {
    n = i;
    lv = levels[i]!;
    d = startDraft(lv);
    tips = 0;
    solved = false;
    screen = 'play';
    cur = { zone: lv.given === 'lifts' ? 'thread' : 'lift', c: 0, r: 0 };
    focus = -1;
  };
  const toMenu = () => {
    screen = 'menu';
    focus = unlocked();
  };
  const clear = () => {
    if (solved) return;
    d = startDraft(lv);
  };
  /** Put one wrong row (or column) right from the answer. */
  const tip = () => {
    if (solved) return;
    const want = cloth(lv, lv.answer);
    if (lv.given !== 'lifts') {
      const r = want.findIndex((row, r) => row.some((col, c) => shows(lv, d, r, c) !== col));
      if (r >= 0 && lv.given === 'threading') {
        d.lifts[r] = [...lv.answer.lifts[r]!];
        tips++;
        check();
        return;
      }
    }
    // Threading wrong: copy the answer's shaft for the first column that differs.
    const c = d.threading.findIndex((s, c) => s !== lv.answer.threading[c]);
    if (c >= 0 && lv.given !== 'threading') {
      d.threading[c] = lv.answer.threading[c]!;
      tips++;
    } else if (lv.given === 'none') {
      // Threading already matches the answer: fix a row of lifts instead.
      const r = want.findIndex((row, r) => row.some((col, cc) => shows(lv, d, r, cc) !== col));
      if (r >= 0) {
        d.lifts[r] = [...lv.answer.lifts[r]!];
        tips++;
      }
    }
    check();
  };

  const at = (x: number, y: number): { zone: Zone; c: number; r: number } | null => {
    const { cs, x0, y0, cy, lx } = layout();
    if (x >= x0 && x < x0 + lv.cols * cs && y >= y0 && y < y0 + lv.shafts * cs) return { zone: 'thread', c: Math.floor((x - x0) / cs), r: lv.shafts - 1 - Math.floor((y - y0) / cs) };
    if (x >= lx && x < lx + lv.shafts * cs && y >= cy && y < cy + lv.rows * cs) return { zone: 'lift', c: Math.floor((x - lx) / cs), r: Math.floor((y - cy) / cs) };
    return null;
  };
  const press = (p: { zone: Zone; c: number; r: number }, drag: boolean) => {
    if (p.zone === 'thread') {
      if (lv.given === 'threading') return;
      if (!drag) paint = { zone: 'thread', value: p.r };
      setThread(p.c, p.r);
    } else {
      if (lv.given === 'lifts') return;
      if (!drag) paint = { zone: 'lift', value: !d.lifts[p.r]![p.c] };
      if (paint?.zone === 'lift') setLift(p.r, p.c, paint.value as boolean);
    }
  };

  const finish = () => {
    if (ended) return;
    ended = true;
    writeJSON(KEY, { stars });
    ctx.onShareText?.(S.share(total(), done()));
    loop.stop();
    render();
    ctx.onGameOver(total() * 100);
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
      const saved = readJSON<{ stars?: number[] } | null>(KEY, null);
      if (saved && Array.isArray(saved.stars)) saved.stars.forEach((v, i) => i < LEVEL_COUNT && (stars[i] = Math.max(0, Math.min(3, v | 0))));
    }
    restored = true;
    screen = 'menu';
    ended = false;
    lastStatus = '';
    focus = unlocked();
    status();
    render();
  };
  reset();
  if (import.meta.env.DEV) Object.assign(window, { __loomwork: () => ({ stars, levels, open, get d() { return d; }, get lv() { return lv; }, check }) });

  return {
    start: () => loop.start(),
    pause: () => {
      loop.stop();
      paint = null;
      save();
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (!loop.running || ended) return;
      const playing = screen === 'play' && !solved;
      if (a.type === 'pointer') {
        kb = false;
        if (a.phase === 'down') {
          const p = playing ? at(a.x, a.y) : null;
          if (p) {
            press(p, false);
            return;
          }
          for (let i = hits.length - 1; i >= 0; i--) {
            const h = hits[i]!;
            if (a.x >= h.x && a.x <= h.x + h.w && a.y >= h.y && a.y <= h.y + h.h) {
              if (!h.off) h.on();
              return;
            }
          }
        } else if (a.phase === 'move' && paint && playing) {
          const p = at(a.x, a.y);
          if (p && p.zone === paint.zone) {
            if (p.zone === 'thread') setThread(p.c, paint.value as number);
            else setLift(p.r, p.c, paint.value as boolean);
          }
        } else if (a.phase === 'up') paint = null;
        return;
      }
      kb = true;
      if (playing) {
        if (a.type === 'direction' && a.pressed) {
          const wide = cur.zone === 'thread' ? lv.cols : lv.shafts;
          const tall = cur.zone === 'thread' ? lv.shafts : lv.rows;
          const dc = a.dir === 'left' ? -1 : a.dir === 'right' ? 1 : 0;
          const dr = cur.zone === 'thread' ? (a.dir === 'up' ? 1 : a.dir === 'down' ? -1 : 0) : a.dir === 'down' ? 1 : a.dir === 'up' ? -1 : 0;
          cur.c = Math.max(0, Math.min(wide - 1, cur.c + dc));
          cur.r = Math.max(0, Math.min(tall - 1, cur.r + dr));
        } else if (a.type === 'primary') {
          press(cur, false);
          paint = null;
        } else if (a.type === 'key') {
          cur = { zone: cur.zone === 'thread' ? 'lift' : 'thread', c: 0, r: 0 };
        } else if (a.type === 'digit') {
          if (a.value === 1) tip();
          else if (a.value === 0) clear();
        }
        return;
      }
      if (a.type === 'direction' && a.pressed) {
        const k = Math.max(1, hits.length);
        focus = (focus + (a.dir === 'up' || a.dir === 'left' ? k - 1 : 1)) % k;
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
