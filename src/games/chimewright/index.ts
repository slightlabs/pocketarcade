import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { createTapper, hit, nextFocus, text, wrapText, type Btn } from '../shared/ui';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { STRINGS } from './strings';
import {
  cell, CHIME, COLS, decode, DROPS, emptyBoard, encode, FLIP, freq, judge, LEFT, level, LEVELS, newProgress, NONE, notesOf, PER_WORLD, pieces, play, RIGHT, ROWS, SCALES, SPLIT, solved, starsFor, starterSong, toolsFor, totalStars, tuneOf, unlocked, WORLDS,
  type Frame, type Level, type Note, type Progress, type Song,
} from './logic';

const W = 360;
const H = 640;
const CW = 40;
const CH = 29;
const BX = 20;
const BY = 158;
const BH = CH * ROWS;
const STRIP = { x: 20, y: 46, w: 320, h: 80 };
const BEAT = 0.23;
const SAVE = 'chimewright:progress';
const STUDIO = 'chimewright:studio';
const FONT = 'system-ui, sans-serif';
const HUES = ['#f87171', '#fb923c', '#facc15', '#a3e635', '#34d399', '#38bdf8', '#a78bfa', '#f472b6'];

interface Hot extends Btn {
  id: string;
  label: string;
  on: () => void;
  fill?: string;
  picked?: boolean;
  bare?: boolean;
}

export default function createChimewright(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  let pr: Progress = newProgress();
  let mode: 'map' | 'level' | 'studio' | 'theirs' = 'map';
  let lv = 0;
  let L: Level = level(0);
  let song: Song = starterSong();
  /** The studio's own page for choosing when marbles drop. */
  let dropping = false;
  let tool = CHIME;
  let hints = 0;
  let run: { kind: 'play' | 'listen'; frames: Frame[]; beat: number; t: number; played: Note[] } | null = null;
  let last: Note[] = [];
  let wonT = -1;
  let stars = 0;
  let worldDone = false;
  let toast = { text: '', t: 0 };
  let tipT = 0;
  let ended = false;
  let kb = false;
  let focus = '';
  const cur = { x: 3, y: 0 };
  const glow = new Array<number>(COLS * ROWS).fill(0);
  let lastStatus = '';
  const tapper = createTapper(18);

  const making = () => mode === 'studio' || mode === 'theirs';
  const say = (s: string, t = 2.8) => (toast = { text: s, t });
  const score = () => totalStars(pr) * 10;
  const save = () => {
    writeJSON(SAVE, pr);
    if (mode === 'studio') writeJSON(STUDIO, encode(song));
  };
  const status = () => {
    ctx.onScore(score());
    const st = mode === 'studio' ? S.studio : mode === 'theirs' ? S.theirs : S.status(lv + 1, totalStars(pr));
    if (st !== lastStatus) ctx.onStatus?.((lastStatus = st));
  };
  const target = (): Note[] => (making() ? tuneOf(song.board, song.drops) : L.tune);
  const begin = (kind: 'play' | 'listen') => {
    last = [];
    toast.t = 0;
    glow.fill(0);
    let frames = play(song.board, song.drops);
    if (kind === 'listen') {
      const end = Math.max(0, ...L.tune.map((n) => n.at)) + 1;
      frames = Array.from({ length: end }, (_, at) => ({ marbles: [], flipped: [], rings: L.tune.filter((n) => n.at === at).map((n) => n.col) }));
    }
    run = { kind, frames, beat: -1, t: 0, played: [] };
  };
  const stop = () => (run = null);
  const open = (n: number) => {
    lv = n;
    pr.current = n;
    L = level(n);
    song = { scale: L.scale, drops: L.drops, board: emptyBoard() };
    mode = 'level';
    dropping = false;
    tool = CHIME;
    hints = 0;
    wonT = -1;
    toast.t = 0;
    tipT = S.tips[n] ? 9 : 0;
    cur.x = L.drops[0]!.col;
    cur.y = 0;
    save();
    begin('listen');
  };
  const openSong = (s: Song, theirs: boolean) => {
    song = s;
    mode = theirs ? 'theirs' : 'studio';
    dropping = false;
    tool = CHIME;
    wonT = -1;
    last = [];
    toast.t = 0;
    run = null;
  };
  const openStudio = () => openSong(decode(readJSON<string>(STUDIO, '')) ?? starterSong(), false);
  const toMap = () => {
    save();
    run = null;
    wonT = -1;
    mode = 'map';
    toast.t = 0;
    focus = `lv${pr.current}`;
  };
  const finishWorld = () => {
    if (ended) return;
    ended = true;
    ctx.onShareText?.(S.result(totalStars(pr), pr.stars.filter((s) => s > 0).length));
    pr.current = Math.min(LEVELS - 1, lv + 1);
    toMap();
    loop.stop();
    render();
    ctx.onGameOver(score());
  };
  const win = () => {
    wonT = 0;
    stars = starsFor(pieces(song.board), L.par);
    const first = pr.stars[lv] === 0;
    pr.stars[lv] = Math.max(pr.stars[lv]!, stars);
    const from = Math.floor(lv / PER_WORLD) * PER_WORLD;
    worldDone = first && pr.stars.slice(from, from + PER_WORLD).every((s) => s > 0);
    focus = 'next';
    haptic(ctx.settings.vibration, [20, 40, 20]);
    for (const c of [0, 2, 4]) beep(ctx.settings.sound, freq(song.scale, c + 1) * 2, 700, 'sine', 0.04);
    save();
  };
  const share = () => {
    if (!target().length) return void say(S.noNotes);
    stop();
    void ctx.shareCreation?.(S.shareText, encode(song)).then((r) => {
      if (r === 'copied') say(S.copied);
      if (r === 'failed') say(S.shareFailed);
      if (!loop.running) render();
    });
  };
  const ring = (cols: number[]) => {
    for (const c of cols) {
      beep(ctx.settings.sound, freq(song.scale, c), 650, 'sine', 0.09);
      beep(ctx.settings.sound, freq(song.scale, c) * 3, 160, 'sine', 0.015);
    }
  };

  /** Place the chosen piece, or take it away if it is already there. */
  const place = (x: number, y: number) => {
    if (run) stop();
    last = [];
    toast.t = 0;
    tipT = Math.min(tipT, 1);
    if (dropping) {
      const at = song.drops.findIndex((d) => d.col === x && d.at === y);
      song.drops = at >= 0 ? song.drops.filter((_, i) => i !== at) : [...song.drops, { col: x, at: y }];
      beep(ctx.settings.sound, at >= 0 ? 260 : 420, 40, 'triangle', 0.04);
    } else {
      const i = cell(x, y);
      song.board[i] = song.board[i] === tool ? NONE : tool;
      if (song.board[i] === CHIME) ring([x]);
      else beep(ctx.settings.sound, song.board[i] ? 420 : 260, 40, 'triangle', 0.04);
    }
    if (mode === 'studio') save();
  };
  const tools = () => [...(making() ? [CHIME, LEFT, RIGHT, SPLIT, FLIP] : toolsFor(lv)), NONE];

  const buttons = (): Hot[] => {
    const out: Hot[] = [];
    const add = (id: string, x: number, y: number, w: number, h: number, label: string, on: () => void, more: Partial<Hot> = {}) => out.push({ id, x, y, w, h, label, on, ...more });
    if (mode === 'map') {
      for (let n = 0; n < LEVELS; n++) add(`lv${n}`, 14 + (n % PER_WORLD) * 56, 60 + Math.floor(n / PER_WORLD) * 98, 52, 58, String(n + 1), () => (unlocked(pr, n) ? open(n) : say(S.locked)), { bare: true });
      add('studio', 14, H - 78, W - 28, 62, '', openStudio, { fill: '#6d28d9' });
      return out;
    }
    if (wonT >= 0) {
      const end = worldDone || lv === LEVELS - 1;
      add('next', 60, 372, W - 120, 52, end ? S.finish : S.next, () => (end ? finishWorld() : open(lv + 1)), { fill: '#16a34a' });
      add('again', 60, 434, W - 120, 46, stars < 3 ? S.better : S.again, () => (wonT = -1));
      return out;
    }
    const list = tools();
    const tw = (W - 16 + 4) / list.length;
    if (!dropping) list.forEach((p, i) => add(`tool${p}`, 8 + i * tw, 512, tw - 4, 42, '', () => (tool = p), { picked: tool === p }));
    const playing = run?.kind === 'play';
    if (making()) {
      const row = (y: number, items: [string, string, () => void, string?][]) => {
        const bw = (W - 16 + 6) / items.length;
        items.forEach(([id, label, on, fill], i) => add(id, 8 + i * bw, y, bw - 6, 36, label, on, { fill }));
      };
      row(560, [
        ['page', dropping ? S.board : S.marbles, () => ((dropping = !dropping), stop(), (cur.y = 0))],
        ['sound', S.sound(song.scale), () => ((song.scale = (song.scale + 1) % SCALES.length), save())],
        ['clear', S.clear, () => (stop(), dropping ? (song.drops = []) : (song.board = emptyBoard()), save())],
      ]);
      row(600, [
        ['map', S.map, toMap],
        ...(ctx.shareCreation ? [['share', S.share, share] as [string, string, () => void]] : []),
        ['play', playing ? S.stop : S.play, () => (playing ? stop() : begin('play')), '#16a34a'],
      ]);
      return out;
    }
    const bw = 88;
    add('map', 8, 566, bw - 6, 48, S.map, toMap);
    add('hint', 8 + bw, 566, bw - 6, 48, S.hint, () => (hints = Math.min(L.par, hints + 1)));
    add('listen', 8 + bw * 2, 566, bw - 6, 48, run?.kind === 'listen' ? S.stop : S.listen, () => (run?.kind === 'listen' ? stop() : begin('listen')));
    add('play', 8 + bw * 3, 566, bw - 8, 48, playing ? S.stop : S.play, () => (playing ? stop() : begin('play')), { fill: '#16a34a' });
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
  const fit = (g: G, s: string, x: number, y: number, max: number, px: number, col: string, weight = 800) => {
    g.font = `${weight} ${px}px ${FONT}`;
    const m = g.measureText(s).width;
    text(g, s, x, y, `${weight} ${m > max ? Math.max(9, (px * max) / m) : px}px ${FONT}`, col);
  };
  const line = (g: G, col: string, w: number, ...p: [number, number][]) => {
    g.strokeStyle = col;
    g.lineWidth = w;
    g.lineCap = 'round';
    g.beginPath();
    for (const [x, y] of p) g.lineTo(x, y);
    g.stroke();
  };
  const ball = (g: G, x: number, y: number, r: number) => {
    const s = g.createRadialGradient(x - r * 0.35, y - r * 0.4, 1, x, y, r);
    s.addColorStop(0, '#fff');
    s.addColorStop(1, '#94a3b8');
    g.fillStyle = s;
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
  };
  /** One piece, centred on (x, y). `lit` runs 0–1 just after a chime rings. */
  const piece = (g: G, p: number, x: number, y: number, hue: string, label = '', lit = 0, right = false) => {
    if (p === CHIME) {
      if (lit > 0) {
        g.globalAlpha *= lit * 0.5;
        box(g, x - 22 - (1 - lit) * 10, y - 12 - (1 - lit) * 10, 44 + (1 - lit) * 20, 24 + (1 - lit) * 20, 14, hue);
        g.globalAlpha /= lit * 0.5;
      }
      box(g, x - 17, y - 8, 34, 16, 8, lit > 0.4 ? '#fff' : hue, 'rgba(0,0,0,0.35)', 1);
      text(g, label || '♪', x, y + 1, `800 12px ${FONT}`, '#111827');
    } else if (p === LEFT) line(g, '#fcd34d', 5, [x + 14, y - 9], [x - 14, y + 9]);
    else if (p === RIGHT) line(g, '#fcd34d', 5, [x - 14, y - 9], [x + 14, y + 9]);
    else if (p === SPLIT) line(g, '#5eead4', 5, [x - 14, y + 9], [x, y - 8], [x + 14, y + 9]);
    else if (p === FLIP) {
      const s = right ? 1 : -1;
      line(g, '#fda4af', 5, [x - s * 12, y - 9], [x + s * 12, y + 9]);
      g.fillStyle = '#fff';
      g.beginPath();
      g.arc(x, y, 4.5, 0, 7);
      g.fill();
      line(g, 'rgba(253,164,175,0.4)', 2, [x + s * 12, y - 9], [x - s * 12, y + 9]);
    }
  };

  const drawStrip = (g: G) => {
    const want = target();
    const end = Math.max(12, ...want.map((n) => n.at + 1), ...last.map((n) => n.at + 1), ...song.drops.map((d) => d.at + 1));
    const bw = STRIP.w / end;
    const bh = STRIP.h / COLS;
    box(g, STRIP.x - 14, STRIP.y - 3, STRIP.w + 20, STRIP.h + 6, 8, '#120c2e', 'rgba(255,255,255,0.15)');
    for (let t = 0; t < end; t += 4) line(g, 'rgba(255,255,255,0.12)', 1, [STRIP.x + t * bw, STRIP.y], [STRIP.x + t * bw, STRIP.y + STRIP.h]);
    const got = run ? run.played : last;
    const dot = (n: Note, fill: string, edge: string) => box(g, STRIP.x + n.at * bw + 1, STRIP.y + (COLS - 1 - n.col) * bh + 1, Math.min(22, bw - 2), bh - 2, 3, fill, edge, 1.5);
    for (let c = 0; c < COLS; c++) text(g, String(c + 1), STRIP.x - 7, STRIP.y + (COLS - 0.5 - c) * bh, `700 9px ${FONT}`, HUES[c]!);
    const has = (list: Note[], n: Note) => list.some((m) => m.at === n.at && m.col === n.col);
    for (const n of want) dot(n, has(got, n) ? HUES[n.col]! : 'rgba(255,255,255,0.06)', HUES[n.col]!);
    if (!making()) for (const n of got) if (!has(want, n)) {
      dot(n, '#7f1d1d', '#fecaca');
      text(g, '✕', STRIP.x + n.at * bw + Math.min(22, bw) / 2, STRIP.y + (COLS - 0.5 - n.col) * bh + 0.5, `800 8px ${FONT}`, '#fff');
    }
    for (const d of song.drops) {
      g.fillStyle = HUES[d.col]!;
      g.beginPath();
      g.arc(STRIP.x + (d.at + 0.5) * bw, STRIP.y + STRIP.h + 2, 2.6, 0, 7);
      g.fill();
    }
    if (run && run.beat >= 0) {
      const x = STRIP.x + Math.min(end, run.beat + run.t / BEAT) * bw;
      line(g, '#fff', 2, [x, STRIP.y], [x, STRIP.y + STRIP.h]);
    }
  };

  const drawBoard = (g: G) => {
    box(g, BX - 6, BY - 4, CW * COLS + 12, BH + 8, 10, '#1e1648', '#4c3d94');
    const rows = dropping ? DROPS : ROWS;
    const rh = BH / rows;
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < COLS; x++) {
        g.fillStyle = (dropping ? Math.floor(y / 4) % 2 : (x + y) % 2) ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.02)';
        g.fillRect(BX + x * CW + 1, BY + y * rh + 1, CW - 2, rh - 2);
      }
    if (dropping) {
      for (let y = 0; y < rows; y++) text(g, String(y + 1), BX - 12, BY + (y + 0.5) * rh, `700 9px ${FONT}`, y % 4 ? '#8b7fc7' : '#fff');
      for (const d of song.drops) ball(g, BX + (d.col + 0.5) * CW, BY + (d.at + 0.5) * rh, 8);
      return;
    }
    const frame = run && run.beat >= 0 ? run.frames[run.beat] : undefined;
    const before = run && run.beat > 0 ? run.frames[run.beat - 1] : undefined;
    for (let i = 0; i < song.board.length; i++) {
      const p = song.board[i]!;
      const x = BX + ((i % COLS) + 0.5) * CW;
      const y = BY + (Math.floor(i / COLS) + 0.5) * CH;
      if (p) piece(g, p, x, y, HUES[i % COLS]!, String((i % COLS) + 1), glow[i], !!before?.flipped.includes(i));
    }
    if (mode === 'level' && hints) {
      let left = hints;
      L.solution.forEach((p, i) => {
        if (!p || left-- <= 0 || song.board[i] === p) return;
        const x = BX + ((i % COLS) + 0.5) * CW;
        const y = BY + (Math.floor(i / COLS) + 0.5) * CH;
        g.globalAlpha = 0.45;
        piece(g, p, x, y, HUES[i % COLS]!, '');
        g.globalAlpha = 1;
        g.setLineDash([4, 4]);
        g.strokeStyle = '#fde047';
        g.lineWidth = 1.5;
        g.strokeRect(x - CW / 2 + 2, y - CH / 2 + 1, CW - 4, CH - 2);
        g.setLineDash([]);
      });
    }
    if (frame && run) {
      const f = run.t / BEAT;
      for (const m of frame.marbles) {
        const i = cell(m.col, m.row);
        const p = song.board[i];
        const to = p === LEFT ? [-1] : p === RIGHT ? [1] : p === SPLIT ? [-1, 1] : p === FLIP ? [frame.flipped.includes(i) ? -1 : 1] : [0];
        for (const d of to) ball(g, BX + (m.col + 0.5 + d * f) * CW, BY + (m.row + f) * CH + 3, 8);
      }
    }
  };
  const drawChute = (g: G) => {
    for (let c = 0; c < COLS; c++) {
      const x = BX + (c + 0.5) * CW;
      const ats = song.drops.filter((d) => d.col === c).map((d) => d.at).sort((a, b) => a - b);
      if (!ats.length) continue;
      const soon = run?.kind === 'play' && ats.includes(run.beat + 1);
      box(g, x - 18, 133, 36, 19, 6, soon ? '#7c3aed' : '#2c2163', '#8b7fc7', 1);
      // The beats this column drops a marble on; the strip's dots show them all.
      const few = ats.length < 3;
      if (few) ball(g, x - 11, 142.5, 4.5);
      const label = ats.slice(0, 3).map((a) => a + 1).join(',') + (ats.length > 3 ? '…' : '');
      fit(g, label, few ? x + 5 : x, 143, few ? 23 : 33, 11, '#fff', 700);
    }
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#2a1d5e');
    bg.addColorStop(1, '#0f0a26');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    const list = buttons();
    if (mode === 'map') {
      fit(g, `★ ${totalStars(pr)}/${LEVELS * 3}`, W / 2, 20, 200, 16, '#fde047');
      for (let k = 0; k < WORLDS; k++) text(g, `${k + 1} · ${S.worlds[k]!}`, 16, 48 + k * 98, `800 14px ${FONT}`, '#ddd6fe', 'left');
      for (const b of list) {
        if (!b.id.startsWith('lv')) continue;
        const n = Number(b.id.slice(2));
        const can = unlocked(pr, n);
        const st = pr.stars[n]!;
        const here = n === pr.current;
        box(g, b.x, b.y, b.w, b.h, 10, st ? '#5b21b6' : can ? '#7c3aed' : '#231a4d', here ? '#fde047' : 'rgba(255,255,255,0.18)', here ? 3 : 1);
        text(g, can ? b.label : '🔒', b.x + b.w / 2, b.y + (st ? 21 : b.h / 2), `800 ${can ? 18 : 14}px ${FONT}`, '#fff');
        if (st) text(g, '★'.repeat(st) + '☆'.repeat(3 - st), b.x + b.w / 2, b.y + 43, `700 12px ${FONT}`, '#fde047');
      }
    } else {
      if (making()) fit(g, mode === 'theirs' ? S.theirs : S.studio, W / 2, 22, W - 40, 17, '#fff');
      else {
        fit(g, `${lv + 1} · ${S.tunes[lv]!}`, 96, 22, 168, 16, '#fff');
        const n = pieces(song.board);
        fit(g, S.pieces(n, L.par), W - 88, 22, 158, 13, n <= L.par ? '#fde047' : '#fdba74');
      }
      drawStrip(g);
      drawChute(g);
      drawBoard(g);
      if (dropping) fit(g, S.beats, W / 2, 533, W - 30, 13, '#ddd6fe', 700);
      if (kb && wonT < 0) {
        const rh = BH / (dropping ? DROPS : ROWS);
        g.strokeStyle = '#fff';
        g.lineWidth = 3;
        roundRectPath(g, BX + cur.x * CW, BY + cur.y * rh, CW, rh, 6);
        g.stroke();
      }
      const tip = mode === 'level' ? S.tips[lv] : undefined;
      if (tip && tipT > 0 && wonT < 0 && toast.t <= 0) {
        g.globalAlpha = Math.min(1, tipT);
        g.font = `700 13px ${FONT}`;
        const lines = g.measureText(tip).width > W - 64 ? 2 : 1;
        const h = 14 + lines * 18;
        box(g, 20, BY + BH - h - 4, W - 40, h, 10, 'rgba(15,8,40,0.95)', '#fde047', 1);
        g.font = `700 13px ${FONT}`;
        g.fillStyle = '#fff';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        wrapText(g, tip, W / 2, BY + BH - h + 12, W - 64, 18);
        g.globalAlpha = 1;
      }
    }
    if (wonT >= 0) {
      g.fillStyle = `rgba(8,4,24,${Math.min(0.65, wonT * 1.5)})`;
      g.fillRect(0, 0, W, H);
      box(g, 36, 206, W - 72, 294, 18, '#2c2163', '#fde047', 2);
      fit(g, S.solved, W / 2, 242, W - 100, 24, '#fff');
      for (let k = 0; k < 3; k++) text(g, k < stars ? '★' : '☆', W / 2 + (k - 1) * 52, 290, `900 42px ${FONT}`, k < stars ? '#fde047' : '#6d5fb0');
      fit(g, S.pieces(pieces(song.board), L.par), W / 2, 340, W - 100, 15, '#ddd6fe');
    }
    for (const b of list) {
      if (!b.bare && (wonT < 0 || b.id === 'next' || b.id === 'again')) {
        box(g, b.x, b.y, b.w, b.h, 10, b.picked ? '#5b21b6' : (b.fill ?? '#362a75'), b.picked ? '#fde047' : 'rgba(255,255,255,0.25)', b.picked ? 3 : 1.5);
        if (b.id === 'studio') {
          fit(g, `♫ ${S.studio}`, W / 2, b.y + 22, b.w - 20, 18, '#fff');
          fit(g, S.studioSub, W / 2, b.y + 44, b.w - 20, 13, '#ddd6fe', 600);
        } else if (b.id === 'tool0') text(g, '✕', b.x + b.w / 2, b.y + 22, `800 18px ${FONT}`, '#fca5a5');
        else if (b.id.startsWith('tool')) piece(g, Number(b.id.slice(4)), b.x + b.w / 2, b.y + 21, '#f9a8d4');
        else fit(g, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, b.w - 8, 14, '#fff');
      }
      if (kb && b.id === focus && (mode === 'map' || wonT >= 0)) {
        g.strokeStyle = '#fff';
        g.lineWidth = 3;
        roundRectPath(g, b.x - 2, b.y - 2, b.w + 4, b.h + 4, 11);
        g.stroke();
      }
    }
    if (toast.t > 0) {
      box(g, 24, 466, W - 48, 34, 10, 'rgba(15,8,40,0.96)', '#fde047');
      fit(g, toast.text, W / 2, 484, W - 66, 13.5, '#fff', 700);
    }
  };

  // ---- time ----------------------------------------------------------------
  const onBeat = () => {
    if (!run) return;
    run.beat++;
    const f = run.frames[run.beat];
    if (!f) return;
    for (const m of f.marbles) if (song.board[cell(m.col, m.row)] === CHIME) glow[cell(m.col, m.row)] = 1;
    for (const col of f.rings) run.played.push({ at: run.beat, col });
    ring(f.rings);
  };
  const finish = () => {
    const r = run!;
    if (making()) {
      // Round up to a whole bar and go again, until stopped.
      if (r.beat < Math.ceil(r.frames.length / 4) * 4 && r.frames.length) return;
      if (r.frames.length) begin('play');
      else stop();
      return;
    }
    if (r.beat < r.frames.length + 1) return;
    stop();
    if (r.kind === 'listen') return;
    last = r.played;
    const v = judge(L.tune, notesOf(r.frames));
    if (solved(v)) win();
    else {
      say(S.wrong(v.missed, v.extra), 3.5);
      beep(ctx.settings.sound, 170, 160, 'triangle', 0.05);
    }
  };
  const update = (dt: number) => {
    toast.t = Math.max(0, toast.t - dt);
    tipT = Math.max(0, tipT - dt);
    if (wonT >= 0) wonT += dt;
    for (let i = 0; i < glow.length; i++) glow[i] = Math.max(0, glow[i]! - dt * 2.5);
    if (run) {
      run.t += dt;
      if (run.t >= BEAT) {
        run.t -= BEAT;
        onBeat();
        if (run.beat >= run.frames.length) finish();
      }
    }
    status();
  };
  const loop = createLoop(update, render, 1 / 60);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    const saved = readJSON<Progress | null>(SAVE, null);
    pr = saved && Array.isArray(saved.stars) && saved.stars.length === LEVELS && saved.current >= 0 && saved.current < LEVELS ? saved : newProgress();
    mode = 'map';
    lv = pr.current;
    focus = `lv${lv}`;
    run = null;
    ended = false;
    worldDone = false;
    wonT = -1;
    toast.t = 0;
    lastStatus = '';
    if (ctx.shared) {
      const got = decode(ctx.shared);
      if (got) openSong(got, true);
      else say(S.badLink, 5);
    }
    status();
    render();
  };
  reset();

  const press = (id: string) => {
    const b = buttons().find((x) => x.id === id);
    if (!b) return;
    b.on();
    const now = buttons();
    if (!now.some((x) => x.id === focus)) focus = now[0]!.id;
  };

  return {
    start: () => {
      loop.start();
      if (mode === 'theirs') begin('play');
    },
    pause: () => {
      loop.stop();
      save();
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (!loop.running || ended) return;
      if (a.type === 'pointer') {
        const tap = tapper.handle(a);
        if (!tap) return;
        kb = false;
        const b = buttons().find((x) => hit(x, tap.x, tap.y));
        if (b) return press(b.id);
        if (mode === 'map' || wonT >= 0) return;
        const x = Math.floor((tap.x - BX) / CW);
        const y = Math.floor(((tap.y - BY) / BH) * (dropping ? DROPS : ROWS));
        if (x >= 0 && x < COLS && y >= 0 && y < (dropping ? DROPS : ROWS)) place(x, y);
        return;
      }
      const menu = mode === 'map' || wonT >= 0;
      if (a.type === 'direction') {
        if (!a.pressed) return;
        kb = true;
        if (menu) {
          const list = buttons();
          focus = list[nextFocus(list, Math.max(0, list.findIndex((b) => b.id === focus)), a.dir)]!.id;
          return;
        }
        const rows = dropping ? DROPS : ROWS;
        if (a.dir === 'left') cur.x = (cur.x + COLS - 1) % COLS;
        if (a.dir === 'right') cur.x = (cur.x + 1) % COLS;
        if (a.dir === 'up') cur.y = (cur.y + rows - 1) % rows;
        if (a.dir === 'down') cur.y = (cur.y + 1) % rows;
      } else if (a.type === 'primary') {
        kb = true;
        if (menu) press(focus);
        else place(cur.x, cur.y);
      } else if (menu) return;
      else if (a.type === 'key') press(a.key === 'e' ? 'play' : making() ? 'page' : 'listen');
      else if (a.type === 'digit') {
        if (a.value === 0) return press('map');
        const t = tools();
        if (a.value <= t.length) press(`tool${t[a.value - 1]!}`);
        else if (a.value === 7) press(making() ? 'sound' : 'hint');
        else if (a.value === 8) press('share');
      }
    },
    dispose: () => {
      loop.stop();
      save();
    },
  };
}
