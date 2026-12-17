import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { dailyLabel, parseDay } from '../shared/daily';
import { pickStrings } from '../shared/i18n';
import { hit, nextFocus, text, wrapText, type Btn } from '../shared/ui';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { STRINGS } from './strings';
import {
  begin, dailyPuzzle, dailyScore, findTyped, LEVELS, levelPuzzle, newProgress, nextMove, PACKS, paths, PER_PACK, spell, starsFor, totalStars, trace, unlocked,
  type Cell, type Lang, type Progress, type Puzzle, type State,
} from './logic';

const W = 360;
const H = 640;
const GRID = { y: 182, h: 356, w: 340 };
const FONT = 'system-ui, sans-serif';
const WOOL = [['#fda4af', '#f43f5e'], ['#fcd34d', '#d97706'], ['#a7f3d0', '#059669'], ['#c4b5fd', '#7c3aed'], ['#bae6fd', '#0284c7']] as const;
const INK = '#2a1526';

interface Hot extends Btn {
  id: string;
  label: string;
  on: () => void;
  fill?: string;
  bare?: boolean;
  glow?: boolean;
}
interface Tile {
  ch: string;
  wool: number;
  /** Height on screen, easing towards the tile's row. */
  y: number;
}

export default function createUnravel(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  let lang: Lang = 'en';
  let pr: Progress = newProgress();
  let screen: 'map' | 'play' = 'map';
  let lv = 0;
  let puzzle: Puzzle = levelPuzzle('en', 0);
  let s: State = begin(puzzle);
  let tiles: Tile[][] = [];
  let past: { s: State; tiles: Tile[][] }[] = [];
  let words: string[] = [];
  let path: Cell[] = [];
  let dragging = false;
  let typed = '';
  let hint: Cell[] = [];
  let hintPath: Cell[] = [];
  let tangled = false;
  let helps = 0;
  let secs = 0;
  let wonT = -1;
  let stars = 0;
  let packDone = false;
  let ended = false;
  let toast = { text: '', t: 0 };
  let tipT = 0;
  let shake = 0;
  let kb = false;
  let focus = '';
  let pressed: string | null = null;
  let lastStatus = '';
  /** Yarn being pulled out of a finished word. */
  let yarn: { x: number; y: number }[] = [];
  let yarnT = 0;
  const snd = () => ctx.settings.sound;
  const saveKey = () => `unravel:progress:${lang}`;

  const say = (m: string, t = 2.4) => (toast = { text: m, t });
  const score = () => (ctx.daily ? (wonT >= 0 ? dailyScore(helps, secs) : 0) : totalStars(pr) * 10);
  const status = () => {
    ctx.onScore(score());
    const st = ctx.daily ? S.daily(s.found.length, words.length) : S.status(lv + 1, totalStars(pr));
    if (st !== lastStatus) ctx.onStatus?.((lastStatus = st));
  };
  const save = () => {
    if (!ctx.daily) writeJSON(saveKey(), pr);
  };
  const load = (p: Puzzle) => {
    puzzle = p;
    s = begin(p);
    tiles = p.grid.map((col, c) => col.map((ch, r) => ({ ch, wool: (c + Math.floor((p.rows - 1 - r) / 2)) % WOOL.length, y: r })));
    words = p.solution.map((x) => x.word).sort((a, b) => a.length - b.length || (a < b ? -1 : 1));
    past = [];
    path = [];
    typed = '';
    hint = [];
    yarn = [];
    tangled = false;
    dragging = false;
    helps = 0;
    secs = 0;
    wonT = -1;
    toast.t = 0;
  };
  const open = (n: number) => {
    lv = n;
    pr.current = n;
    load(levelPuzzle(lang, n));
    screen = 'play';
    tipT = S.tips[n] ? 9 : 0;
    save();
  };
  const toMap = () => {
    save();
    screen = 'map';
    toast.t = 0;
    wonT = -1;
    focus = `lv${pr.current}`;
  };
  const finishPack = () => {
    if (ended) return;
    ended = true;
    ctx.onShareText?.(S.share(totalStars(pr), pr.stars.filter((x) => x > 0).length));
    pr.current = Math.min(LEVELS - 1, lv + 1);
    toMap();
    loop.stop();
    render();
    ctx.onGameOver(score());
  };
  const win = () => {
    wonT = 0;
    focus = 'next';
    haptic(ctx.settings.vibration, [20, 40, 20]);
    [523, 659, 784, 1047].forEach((f) => beep(snd(), f, 350, 'triangle', 0.035));
    if (ctx.daily) return;
    stars = starsFor(helps);
    const first = pr.stars[lv] === 0;
    pr.stars[lv] = Math.max(pr.stars[lv]!, stars);
    const from = Math.floor(lv / PER_PACK) * PER_PACK;
    packDone = first && pr.stars.slice(from, from + PER_PACK).every((x) => x > 0);
    save();
  };

  // ---- the grid ------------------------------------------------------------
  const size = () => Math.min(58, GRID.w / puzzle.cols, GRID.h / puzzle.rows);
  const spot = (c: number, r: number) => {
    const z = size();
    return { x: W / 2 + (c - (puzzle.cols - 1) / 2) * z, y: GRID.y + GRID.h - (r + 0.5) * z };
  };
  /** The letter under a finger; a little short of the full square, so diagonals are easy. */
  const under = (x: number, y: number, reach: number): Cell | null => {
    const z = size();
    for (let c = 0; c < s.grid.length; c++)
      for (let r = 0; r < s.grid[c]!.length; r++) {
        const p = spot(c, r);
        if (Math.hypot(x - p.x, y - p.y) < z * reach) return { c, r };
      }
    return null;
  };
  const same = (a?: Cell, b?: Cell) => !!a && !!b && a.c === b.c && a.r === b.r;
  const submit = (p: Cell[]) => {
    const next = trace(s, p);
    if (!next) {
      if (p.length > 2) {
        say(S.notHere, 1.6);
        shake = 0.35;
        beep(snd(), 180, 120, 'triangle', 0.05);
      }
      return;
    }
    past.push({ s, tiles: tiles.map((c) => c.map((t) => ({ ...t }))) });
    yarn = p.map((a) => spot(a.c, a.r));
    yarnT = ctx.settings.reducedMotion ? 0 : 0.7;
    tiles = tiles.map((col, c) => col.filter((_, r) => !p.some((a) => a.c === c && a.r === r)));
    s = next;
    hint = [];
    toast.t = 0;
    tipT = Math.min(tipT, 1);
    haptic(ctx.settings.vibration, 12);
    p.forEach((_, i) => i < 5 && beep(snd(), 392 * 2 ** (i / 6), 160 + i * 60, 'triangle', 0.03));
    if (!s.left.length) return win();
    tangled = nextMove(s) === 'stuck';
    if (tangled) say(S.tangled, 4);
  };
  const undo = () => {
    const b = past.pop();
    if (!b) return;
    s = b.s;
    tiles = b.tiles;
    hint = [];
    yarn = [];
    toast.t = 0;
    helps++;
    tangled = nextMove(s) === 'stuck';
    beep(snd(), 300, 90, 'triangle', 0.04);
  };
  const askHint = () => {
    if (tangled) return void say(S.tangled, 3);
    if (!hint.length) {
      const m = nextMove(s);
      const p = Array.isArray(m) ? m : s.left.flatMap((w) => paths(s.grid, w))[0];
      if (!p) return;
      hintPath = p;
    }
    if (hint.length >= hintPath.length) return;
    hint = hintPath.slice(0, Math.min(hintPath.length, hint.length + (hint.length ? 1 : 2)));
    helps++;
  };

  const buttons = (): Hot[] => {
    const out: Hot[] = [];
    const add = (id: string, x: number, y: number, w: number, h: number, label: string, on: () => void, more: Partial<Hot> = {}) => out.push({ id, x, y, w, h, label, on, ...more });
    if (screen === 'map') {
      for (let n = 0; n < LEVELS; n++) {
        const k = n % PER_PACK;
        add(`lv${n}`, 12 + (k % 6) * 57, 58 + Math.floor(n / PER_PACK) * 116 + Math.floor(k / 6) * 45, 51, 41, String(n + 1), () => (unlocked(pr, n) ? open(n) : say(S.locked)), { bare: true });
      }
      return out;
    }
    if (wonT >= 0) {
      if (ctx.daily) return out;
      const end = packDone || lv === LEVELS - 1;
      add('next', 60, 372, W - 120, 52, end ? S.finish : S.next, () => (end ? finishPack() : open(lv + 1)), { fill: '#16a34a' });
      add('again', 60, 434, W - 120, 46, S.again, () => open(lv));
      return out;
    }
    const list: [string, string, () => void][] = [['undo', S.undo, undo], ['hint', S.hint, askHint], ['restart', S.restart, () => {
      const [h, t] = [helps, secs];
      load(puzzle);
      // The daily counts what you have already used.
      if (ctx.daily) [helps, secs] = [h + 1, t];
    }]];
    if (!ctx.daily) list.unshift(['map', S.map, toMap]);
    const bw = (W - 16 + 6) / list.length;
    list.forEach(([id, label, on], i) => add(id, 8 + i * bw, 564, bw - 6, 48, label, on, { glow: id === 'undo' && tangled }));
    return out;
  };

  // ---- drawing -------------------------------------------------------------
  type G = CanvasRenderingContext2D;
  const box = (g: G, x: number, y: number, w: number, h: number, r: number, fill: string, edge?: string, lw = 1.5) => {
    g.fillStyle = fill;
    roundRectPath(g, x, y, w, h, r);
    g.fill();
    if (edge) {
      g.strokeStyle = edge;
      g.lineWidth = lw;
      g.stroke();
    }
  };
  const fit = (g: G, m: string, x: number, y: number, max: number, px: number, col: string, weight = 800) => {
    g.font = `${weight} ${px}px ${FONT}`;
    const w = g.measureText(m).width;
    text(g, m, x, y, `${weight} ${w > max ? Math.max(9, (px * max) / w) : px}px ${FONT}`, col);
  };
  const stroke = (g: G, pts: { x: number; y: number }[], col: string, w: number) => {
    g.strokeStyle = col;
    g.lineWidth = w;
    g.lineCap = g.lineJoin = 'round';
    g.beginPath();
    for (const p of pts) g.lineTo(p.x, p.y);
    g.stroke();
  };

  const drawWords = (g: G) => {
    // Each hidden word is a row of empty stitches until it is found.
    const rows: string[][] = [[]];
    const wide = (w: string) => w.length * 13 + 12;
    let x = 0;
    for (const w of words) {
      if (x + wide(w) > W - 20) {
        rows.push([]);
        x = 0;
      }
      rows.at(-1)!.push(w);
      x += wide(w) + 6;
    }
    rows.forEach((row, i) => {
      let at = (W - row.reduce((a, w) => a + wide(w) + 6, -6)) / 2;
      const y = 66 + i * 27;
      for (const w of row) {
        const got = s.found.includes(w);
        box(g, at, y, wide(w), 22, 7, got ? '#be185d' : '#4a2440', got ? '#fbcfe8' : 'rgba(255,255,255,0.15)', 1);
        [...w].forEach((ch, k) => {
          const cx = at + 12.5 + k * 13;
          if (got) text(g, ch, cx, y + 12, `800 12px ${FONT}`, '#fff');
          else box(g, cx - 4.5, y + 8, 9, 6, 3, '#8f5f82');
        });
        at += wide(w) + 6;
      }
    });
  };
  const drawGrid = (g: G) => {
    const z = size();
    const dx = shake > 0 && !ctx.settings.reducedMotion ? Math.sin(shake * 60) * 4 : 0;
    const w = puzzle.cols * z;
    box(g, W / 2 - w / 2 - 6, GRID.y + GRID.h - puzzle.rows * z - 6, w + 12, puzzle.rows * z + 12, 14, '#2a1526', '#5b2f4f');
    tiles.forEach((col, c) => col.forEach((t, r) => {
      const p = spot(c, t.y);
      const on = path.some((a) => a.c === c && a.r === r);
      const [light, dark] = WOOL[t.wool]!;
      const k = z / 2 - 2;
      box(g, p.x - k + (on ? dx : 0), p.y - k, k * 2, k * 2, 9, on ? '#fff' : light, on ? dark : undefined, 3);
      // Knit stitches: a column of small Vs each side of the letter.
      g.globalAlpha = 0.3;
      g.strokeStyle = dark;
      g.lineWidth = 2;
      g.beginPath();
      for (const sx of [-0.62, 0.62]) for (let j = -2; j <= 2; j++) {
        const y = p.y + j * k * 0.38;
        g.moveTo(p.x + (sx - 0.2) * k, y - 3);
        g.lineTo(p.x + sx * k, y + 2);
        g.lineTo(p.x + (sx + 0.2) * k, y - 3);
      }
      g.stroke();
      g.globalAlpha = 1;
      const h = hint.findIndex((a) => a.c === c && a.r === r);
      if (h >= 0) {
        box(g, p.x - k, p.y - k, k * 2, k * 2, 9, 'rgba(255,255,255,0.35)', '#fff', 4);
        box(g, p.x + k - 14, p.y - k - 2, 16, 16, 8, INK);
        text(g, String(h + 1), p.x + k - 6, p.y - k + 7, `800 11px ${FONT}`, '#fff');
      }
      text(g, t.ch, p.x + (on ? dx : 0), p.y + 1, `800 ${Math.round(z * 0.5)}px ${FONT}`, INK);
    }));
    if (path.length > 1) {
      g.globalAlpha = 0.45;
      stroke(g, path.map((a) => spot(a.c, a.r)), '#be185d', 9);
      g.globalAlpha = 1;
    }
    if (yarnT > 0 && yarn.length) {
      // The thread slips out from one end to the other.
      const f = 1 - yarnT / 0.7;
      const from = Math.floor(f * yarn.length);
      const wave = yarn.slice(from).map((p, i) => ({ x: p.x + Math.sin(i * 2 + f * 16) * 9 * f, y: p.y - f * 26 }));
      g.globalAlpha = 1 - f;
      stroke(g, [{ x: W + 20, y: 120 }, ...wave], '#fb7185', 4);
      g.globalAlpha = 1;
    }
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#5b2350');
    bg.addColorStop(1, '#23101f');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    const list = buttons();
    if (screen === 'map') {
      fit(g, `★ ${totalStars(pr)}/${LEVELS * 3}`, W / 2, 20, 200, 16, '#fde047');
      for (let k = 0; k < PACKS; k++) text(g, `${k + 1} · ${S.packs[k]!}`, 14, 45 + k * 116, `800 14px ${FONT}`, '#fbcfe8', 'left');
      for (const b of list) {
        const n = Number(b.id.slice(2));
        const can = unlocked(pr, n);
        const st = pr.stars[n]!;
        const here = n === pr.current;
        box(g, b.x, b.y, b.w, b.h, 9, st ? '#9d174d' : can ? '#db2777' : '#3d1d35', here ? '#fde047' : 'rgba(255,255,255,0.18)', here ? 3 : 1);
        text(g, can ? b.label : '🔒', b.x + b.w / 2, b.y + (st ? 15 : b.h / 2), `800 ${can ? 16 : 13}px ${FONT}`, '#fff');
        if (st) text(g, '★'.repeat(st) + '☆'.repeat(3 - st), b.x + b.w / 2, b.y + 31, `700 11px ${FONT}`, '#fde047');
      }
    } else {
      fit(g, puzzle.clue, W / 2, 32, W - 40, 22, '#fff');
      drawWords(g);
      const now = path.length ? spell(s.grid, path) : typed;
      if (now) fit(g, now, W / 2, 162, W - 60, 22, '#fde047');
      drawGrid(g);
      const tip = ctx.daily ? undefined : S.tips[lv];
      if (tip && tipT > 0 && wonT < 0 && toast.t <= 0) {
        g.globalAlpha = Math.min(1, tipT);
        g.font = `700 13px ${FONT}`;
        const lines = Math.ceil(g.measureText(tip).width / (W - 80));
        const h = 12 + lines * 18;
        box(g, 20, 182, W - 40, h, 10, 'rgba(35,16,31,0.95)', '#fde047', 1);
        g.font = `700 13px ${FONT}`;
        g.fillStyle = '#fff';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        wrapText(g, tip, W / 2, 198, W - 64, 18);
        g.globalAlpha = 1;
      }
    }
    if (wonT >= 0 && !ctx.daily) {
      g.fillStyle = `rgba(20,8,18,${Math.min(0.6, wonT * 1.5)})`;
      g.fillRect(0, 0, W, H);
      box(g, 36, 206, W - 72, 294, 18, '#5b2350', '#fde047', 2);
      fit(g, S.solved, W / 2, 242, W - 100, 24, '#fff');
      for (let k = 0; k < 3; k++) text(g, k < stars ? '★' : '☆', W / 2 + (k - 1) * 52, 290, `900 42px ${FONT}`, k < stars ? '#fde047' : '#9d6b91');
      fit(g, S.helps(helps), W / 2, 340, W - 100, 15, '#fbcfe8');
    } else if (wonT >= 0) fit(g, S.solved, W / 2, 360, W - 60, 34, '#fde047');
    for (const b of list) {
      if (!b.bare) {
        box(g, b.x, b.y, b.w, b.h, 10, b.glow ? '#be185d' : (b.fill ?? '#6b2f5e'), b.glow ? '#fde047' : 'rgba(255,255,255,0.25)', b.glow ? 3 : 1.5);
        fit(g, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, b.w - 8, 14, '#fff');
      }
      if (kb && b.id === focus && (screen === 'map' || wonT >= 0)) {
        g.strokeStyle = '#fff';
        g.lineWidth = 3;
        roundRectPath(g, b.x - 2, b.y - 2, b.w + 4, b.h + 4, 11);
        g.stroke();
      }
    }
    if (toast.t > 0) {
      const y = screen === 'map' ? 600 : 145;
      box(g, 24, y, W - 48, 32, 10, 'rgba(35,16,31,0.97)', '#fde047');
      fit(g, toast.text, W / 2, y + 17, W - 66, 13.5, '#fff', 700);
    }
  };

  // ---- time ----------------------------------------------------------------
  const update = (dt: number) => {
    toast.t = Math.max(0, toast.t - dt);
    tipT = Math.max(0, tipT - dt);
    shake = Math.max(0, shake - dt);
    yarnT = Math.max(0, yarnT - dt);
    for (const col of tiles) col.forEach((t, r) => (t.y = ctx.settings.reducedMotion || t.y - r < 0.01 ? r : t.y - Math.min(t.y - r, dt * (5 + (t.y - r) * 5))));
    if (screen === 'play' && wonT < 0) secs += dt;
    if (wonT >= 0) {
      wonT += dt;
      if (ctx.daily && wonT > 1.2 && !ended) {
        ended = true;
        status();
        loop.stop();
        render();
        const t = Math.floor(secs);
        const day = parseDay(ctx.daily);
        ctx.onShareText?.(S.shareDaily(day ? dailyLabel(day) : ctx.daily, words.length, helps, `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`));
        ctx.onGameOver(score());
        return;
      }
    }
    status();
  };
  const loop = createLoop(update, render, 1 / 60);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    lang = S === STRINGS.es ? 'es' : 'en';
    const saved = readJSON<Progress | null>(saveKey(), null);
    pr = saved && Array.isArray(saved.stars) && saved.stars.length === LEVELS && saved.current >= 0 && saved.current < LEVELS ? saved : newProgress();
    lv = pr.current;
    focus = `lv${lv}`;
    ended = false;
    packDone = false;
    lastStatus = '';
    pressed = null;
    tipT = 0;
    load(ctx.daily ? dailyPuzzle(lang, ctx.daily) : levelPuzzle(lang, lv));
    screen = ctx.daily ? 'play' : 'map';
    status();
    render();
  };
  reset();

  const press = (id: string) => {
    const b = buttons().find((x) => x.id === id);
    if (!b) return;
    beep(snd(), 520, 25, 'triangle', 0.025);
    path = [];
    typed = '';
    b.on();
    const now = buttons();
    if (now.length && !now.some((x) => x.id === focus)) focus = now[0]!.id;
  };

  return {
    start: () => loop.start(),
    pause: () => {
      loop.stop();
      path = [];
      dragging = false;
      save();
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (!loop.running || ended) return;
      const menu = screen === 'map' || wonT >= 0;
      if (a.type === 'pointer') {
        if (a.phase === 'down') {
          kb = false;
          const b = buttons().find((x) => hit(x, a.x, a.y));
          pressed = b?.id ?? null;
          if (b || menu) return;
          const at = under(a.x, a.y, 0.6);
          if (!at) return;
          typed = '';
          path = [at];
          dragging = true;
        } else if (a.phase === 'move') {
          if (!dragging) return;
          const at = under(a.x, a.y, 0.42);
          if (!at || same(at, path.at(-1))) return;
          if (same(at, path.at(-2))) path.pop();
          else if (!path.some((p) => same(p, at)) && Math.abs(at.c - path.at(-1)!.c) <= 1 && Math.abs(at.r - path.at(-1)!.r) <= 1) {
            path.push(at);
            beep(snd(), 330 + path.length * 40, 35, 'triangle', 0.025);
          }
        } else {
          if (dragging) {
            dragging = false;
            const p = path;
            path = [];
            submit(p);
          }
          const id = pressed;
          pressed = null;
          const b = id && buttons().find((x) => x.id === id);
          if (b && hit(b, a.x, a.y)) press(b.id);
        }
        return;
      }
      if (a.type === 'direction') {
        if (!a.pressed || !menu) return;
        kb = true;
        const list = buttons();
        if (list.length) focus = list[nextFocus(list, Math.max(0, list.findIndex((b) => b.id === focus)), a.dir)]!.id;
      } else if (a.type === 'primary') {
        kb = true;
        if (menu) return press(focus);
        if (!typed) return;
        const p = findTyped(s, typed);
        const word = typed;
        typed = '';
        if (p) submit(p);
        else {
          say(word.length > 2 && paths(s.grid, word).length ? S.notHere : S.noPath, 1.8);
          beep(snd(), 180, 120, 'triangle', 0.05);
        }
      } else if (menu) return;
      else if (a.type === 'letter') {
        path = [];
        if (typed.length < 10) typed += a.letter;
      } else if (a.type === 'digit') {
        if (a.erase) typed = typed.slice(0, -1);
        else press(['map', 'hint', 'undo', 'restart'][a.value] ?? '');
      }
    },
    dispose: () => {
      loop.stop();
      save();
    },
  };
}
