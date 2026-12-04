import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { palette, prepareContext, roundRectPath } from '../shared/canvas';
import { createRng } from '../shared/math';
import { beep, haptic } from '../shared/sound';
import { toDifficulty } from '../shared/difficulty';
import { dailyRng } from '../shared/daily';
import {
  createMahjongState,
  freeTiles,
  isFree,
  LAYOUTS,
  MAX_SHUFFLES,
  shuffle,
  step,
  tap,
  undo,
  takeHint,
  type MahjongState,
  type Tile,
} from './logic';
import { pickStrings } from '../shared/i18n';
import { STRINGS } from './strings';

export const W = 360;
export const H = 600;
const TW = 36;
const TH = 46;
const DEPTH = 4;
const TOP = 46;
const BAR = { y: H - 50, h: 40 };
const BUTTONS = ['undo', 'hint', 'shuffle'] as const;
const CJK = '"Noto Serif CJK JP", "Noto Serif CJK SC", "Songti SC", "SimSun", serif';
const NUMERALS = ['一', '二', '三', '四', '五', '六', '七', '八', '九'];
const WINDS = ['東', '南', '西', '北'];

/** Dot / stick layouts for 1–9, in grid steps from the tile centre. */
const PATTERNS: [number, number][][] = [
  [[0, 0]],
  [[0, -1], [0, 1]],
  [[-1, -1], [0, 0], [1, 1]],
  [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
  [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
  [[-1, -1.3], [0, -1], [1, -0.7], [-1, 0.35], [1, 0.35], [-1, 1.3], [1, 1.3]],
  [[-1, -1.35], [1, -1.35], [-1, -0.45], [1, -0.45], [-1, 0.45], [1, 0.45], [-1, 1.35], [1, 1.35]],
  [[-1, -1], [0, -1], [1, -1], [-1, 0], [0, 0], [1, 0], [-1, 1], [0, 1], [1, 1]],
];
const DOT_COLORS = ['#1d4ed8', '#15803d', '#b91c1c'];

function drawFace(g: CanvasRenderingContext2D, kind: number, cx: number, cy: number): void {
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  if (kind < 9) {
    const n = kind + 1;
    const r = n === 1 ? 9 : n > 6 ? 3.3 : 3.8;
    PATTERNS[kind]!.forEach(([dx, dy], i) => {
      g.fillStyle = DOT_COLORS[(i + n) % 3]!;
      g.beginPath();
      g.arc(cx + dx * 9, cy + dy * 11, r, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#fbf8ef';
      g.beginPath();
      g.arc(cx + dx * 9, cy + dy * 11, r * 0.4, 0, Math.PI * 2);
      g.fill();
    });
  } else if (kind < 18) {
    const n = kind - 8;
    if (n === 1) {
      g.fillStyle = '#15803d';
      roundRectPath(g, cx - 3.5, cy - 15, 7, 30, 3);
      g.fill();
      g.fillStyle = '#b91c1c';
      g.beginPath();
      g.arc(cx, cy - 15, 4, 0, Math.PI * 2);
      g.fill();
    } else {
      PATTERNS[kind - 9]!.forEach(([dx, dy], i) => {
        g.fillStyle = i % 4 === 3 ? '#b91c1c' : '#15803d';
        const h = n > 6 ? 7 : 9;
        roundRectPath(g, cx + dx * 9 - 2, cy + dy * 11 - h / 2, 4, h, 1.5);
        g.fill();
      });
    }
  } else if (kind < 27) {
    g.fillStyle = '#1e3a8a';
    g.font = `700 15px ${CJK}`;
    g.fillText(NUMERALS[kind - 18]!, cx, cy - 9);
    g.fillStyle = '#b91c1c';
    g.font = `700 15px ${CJK}`;
    g.fillText('萬', cx, cy + 10);
  } else if (kind < 31) {
    g.fillStyle = '#0f172a';
    g.font = `700 22px ${CJK}`;
    g.fillText(WINDS[kind - 27]!, cx, cy + 1);
  } else if (kind === 31) {
    g.fillStyle = '#b91c1c';
    g.font = `700 24px ${CJK}`;
    g.fillText('中', cx, cy + 1);
  } else if (kind === 32) {
    g.fillStyle = '#15803d';
    g.font = `700 22px ${CJK}`;
    g.fillText('發', cx, cy + 1);
  } else {
    g.strokeStyle = '#1d4ed8';
    g.lineWidth = 2;
    roundRectPath(g, cx - 10, cy - 14, 20, 28, 2);
    g.stroke();
  }
  g.textBaseline = 'alphabetic';
}

export default function createMahjong(ctx: GameContext): Game {
  const S = pickStrings(STRINGS, ctx.locale());
  const rng = createRng();
  let s: MahjongState = createMahjongState(ctx.daily ? dailyRng(ctx.daily, 'mahjong') : rng, toDifficulty(ctx.variant()));
  let vanish: { tile: Tile; t: number }[] = [];
  let hinted: number[] = [];
  let hintT = 0;
  let shake: { id: number; t: number } | null = null;
  let endT = -1;
  let keyboard = false;
  let cursor = -1;
  let banner = '';

  const geom = () => {
    const [w0, h0] = LAYOUTS[s.difficulty][0]!;
    const layers = LAYOUTS[s.difficulty].length;
    return {
      ox: (W - w0 * TW) / 2 + ((layers - 1) * DEPTH) / 2,
      oy: TOP + (BAR.y - 10 - TOP - h0 * TH) / 2 + ((layers - 1) * DEPTH) / 2,
    };
  };
  const tileRect = (t: Tile) => {
    const { ox, oy } = geom();
    return { x: ox + t.x * (TW / 2) - t.z * DEPTH, y: oy + t.y * (TH / 2) - t.z * DEPTH };
  };
  const drawOrder = () => [...s.tiles].sort((a, b) => a.z - b.z || a.y - b.y || a.x - b.x);
  const pairsLeft = () => s.tiles.filter((t) => !t.gone).length / 2;
  const status = () => ctx.onStatus?.(S.status(pairsLeft(), s.combo));

  const checkStuck = () => {
    banner = '';
    if (!s.stuck || s.won) return;
    if (s.shuffles < MAX_SHUFFLES) banner = S.noPairs;
    else {
      banner = S.noMoves;
      endT = 0;
    }
  };

  const update = (dt: number) => {
    step(s, dt);
    vanish = vanish.filter((v) => (v.t += dt) < 0.3);
    if (hinted.length && (hintT += dt) > 2.2) hinted = [];
    if (shake && (shake.t += dt) > 0.3) shake = null;
    if (endT >= 0) {
      endT += dt;
      if (endT > 1.5) {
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
    const bg = g.createRadialGradient(W / 2, H * 0.45, 30, W / 2, H * 0.45, H * 0.75);
    bg.addColorStop(0, '#134e4a');
    bg.addColorStop(1, '#0b1530');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);

    g.font = '600 14px system-ui, sans-serif';
    g.fillStyle = palette.muted;
    g.textAlign = 'left';
    g.fillText(S.pairs(pairsLeft()), 12, 28);
    g.textAlign = 'right';
    g.fillText(`${Math.floor(s.time / 60)}:${String(Math.floor(s.time % 60)).padStart(2, '0')}`, W - 12, 28);
    if (s.combo > 1) {
      g.textAlign = 'center';
      g.fillStyle = palette.amber;
      g.fillText(`Combo ×${s.combo}`, W / 2, 28);
    }

    const hintSet = new Set(hinted);
    const pulse = 0.5 + 0.5 * Math.sin(hintT * 10);
    const drawTile = (t: Tile, alpha = 1, lift = 0) => {
      const { x, y } = tileRect(t);
      const sx = shake?.id === t.id ? Math.sin(shake.t * 60) * 3 * (1 - shake.t / 0.3) : 0;
      const free = isFree(s.tiles, t) || alpha < 1;
      g.globalAlpha = alpha;
      // Thickness, then the face.
      g.fillStyle = '#9a8f74';
      roundRectPath(g, x + sx + DEPTH, y - lift + DEPTH, TW, TH, 5);
      g.fill();
      g.fillStyle = '#c9bfa3';
      roundRectPath(g, x + sx + DEPTH / 2, y - lift + DEPTH / 2, TW, TH, 5);
      g.fill();
      g.fillStyle = s.selected === t.id ? '#fde68a' : free ? '#fbf8ef' : '#ddd6c1';
      roundRectPath(g, x + sx, y - lift, TW, TH, 5);
      g.fill();
      g.strokeStyle = 'rgba(0,0,0,0.25)';
      g.lineWidth = 1;
      g.stroke();
      drawFace(g, t.kind, x + sx + TW / 2, y - lift + TH / 2);
      if (!free) {
        g.fillStyle = 'rgba(30,41,59,0.16)';
        roundRectPath(g, x + sx, y - lift, TW, TH, 5);
        g.fill();
      }
      if (hintSet.has(t.id) || (keyboard && cursor === t.id)) {
        g.strokeStyle = hintSet.has(t.id) ? `rgba(45,212,191,${0.5 + 0.5 * pulse})` : palette.amber;
        g.lineWidth = 3;
        roundRectPath(g, x + sx - 1.5, y - lift - 1.5, TW + 3, TH + 3, 6);
        g.stroke();
      }
      g.globalAlpha = 1;
    };
    for (const t of drawOrder()) if (!t.gone) drawTile(t);
    for (const v of vanish) drawTile(v.tile, 1 - v.t / 0.3, v.t * 40);

    // Buttons.
    const bw = (W - 24 - 16) / 3;
    BUTTONS.forEach((b, k) => {
      const x = 12 + k * (bw + 8);
      const off = b === 'shuffle' && s.shuffles >= MAX_SHUFFLES;
      const glow = b === 'shuffle' && s.stuck && !off;
      g.fillStyle = glow ? palette.cyan : off ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.1)';
      roundRectPath(g, x, BAR.y, bw, BAR.h, 12);
      g.fill();
      g.fillStyle = glow ? '#042f2e' : off ? 'rgba(230,237,247,0.3)' : palette.text;
      g.font = '600 14px system-ui, sans-serif';
      g.textAlign = 'center';
      const label = b === 'undo' ? S.undo : b === 'hint' ? S.hint : S.shuffle(MAX_SHUFFLES - s.shuffles);
      g.fillText(label, x + bw / 2, BAR.y + 25);
    });

    const msg = s.won ? S.cleared : banner;
    if (msg) {
      g.fillStyle = 'rgba(2,6,23,0.7)';
      roundRectPath(g, 30, H / 2 - 34, W - 60, 56, 14);
      g.fill();
      g.fillStyle = s.won ? palette.amber : palette.text;
      g.font = `800 ${s.won ? 28 : 18}px system-ui, sans-serif`;
      g.textAlign = 'center';
      g.fillText(msg, W / 2, H / 2 + 2);
    }
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    s = createMahjongState(ctx.daily ? dailyRng(ctx.daily, 'mahjong') : rng, toDifficulty(ctx.variant()));
    vanish = [];
    hinted = [];
    endT = -1;
    banner = '';
    cursor = -1;
    ctx.onScore(0);
    status();
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    // Dev-only hook for scripts and tests; stripped from production builds.
    (window as unknown as { __mahjongState?: () => MahjongState }).__mahjongState = () => s;
  }

  const pick = (id: number) => {
    const pair = s.tiles[s.selected];
    const res = tap(s, id);
    const sound = ctx.settings.sound;
    if (res === 'blocked') {
      shake = { id, t: 0 };
      beep(sound, 150, 50, 'triangle');
    } else if (res === 'select') beep(sound, 520, 25, 'square');
    else if (res === 'deselect') beep(sound, 380, 25, 'square');
    else if (res === 'match' || res === 'won') {
      vanish.push({ tile: pair!, t: 0 }, { tile: s.tiles[id]!, t: 0 });
      hinted = [];
      beep(sound, 600 + s.combo * 80, 80, 'triangle');
      haptic(ctx.settings.vibration, 12);
      if (res === 'won') {
        beep(sound, 1046, 300, 'triangle');
        haptic(ctx.settings.vibration, [20, 40, 20, 40, 40]);
        endT = 0;
      }
    }
    ctx.onScore(s.score);
    status();
    checkStuck();
  };

  const button = (b: (typeof BUTTONS)[number]) => {
    const sound = ctx.settings.sound;
    if (b === 'undo') {
      if (undo(s)) beep(sound, 300, 30, 'triangle');
    } else if (b === 'hint') {
      const p = takeHint(s);
      if (p) {
        hinted = [p[0].id, p[1].id];
        hintT = 0;
        beep(sound, 760, 60, 'triangle');
      }
    } else if (shuffle(s)) {
      beep(sound, 440, 120, 'triangle');
      hinted = [];
    }
    ctx.onScore(s.score);
    status();
    checkStuck();
  };

  /** Topmost tile under a point. */
  const tileAt = (x: number, y: number) => {
    const order = drawOrder().reverse();
    for (const t of order) {
      if (t.gone) continue;
      const r = tileRect(t);
      if (x >= r.x && x <= r.x + TW && y >= r.y && y <= r.y + TH) return t.id;
    }
    return -1;
  };

  return {
    start: () => loop.start(),
    pause: () => loop.stop(),
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(action: InputAction) {
      if (endT >= 0 || s.won) return;
      if (action.type === 'pointer') {
        if (action.phase !== 'down') return;
        keyboard = false;
        const { x, y } = action;
        if (y >= BAR.y && y <= BAR.y + BAR.h) {
          const k = Math.floor((x - 12) / ((W - 24) / 3));
          if (k >= 0 && k < 3) button(BUTTONS[k]!);
          return;
        }
        const id = tileAt(x, y);
        if (id >= 0) pick(id);
        return;
      }
      // Keyboard: arrows step through the free tiles, Space picks, ↑ hint, ↓ undo.
      if (action.type === 'direction' && action.pressed) {
        keyboard = true;
        const free = freeTiles(s).sort((a, b) => a.y - b.y || a.x - b.x);
        if (!free.length) return;
        if (action.dir === 'up') return button('hint');
        if (action.dir === 'down') return button('undo');
        const i = free.findIndex((t) => t.id === cursor);
        const d = action.dir === 'right' ? 1 : -1;
        cursor = free[(i + d + free.length) % free.length]!.id;
        return;
      }
      if (action.type === 'primary') {
        if (!keyboard || cursor < 0) {
          keyboard = true;
          cursor = freeTiles(s)[0]?.id ?? -1;
          return;
        }
        pick(cursor);
      }
      if (action.type === 'digit' && action.value === 0) button('shuffle');
    },
    dispose: () => loop.stop(),
  };
}
