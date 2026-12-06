import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { palette, prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { createRng } from '../shared/math';
import { toOpponent } from '../shared/opponent';
import { createTapper, drawButton, hit, type Btn } from '../shared/ui';
import { TARGET, WIN_BONUS, chooseMove, deal, draw, ends, isDouble, movesFor, other, pass, play, result, sameTile, type Move, type Player, type Result, type Round, type Tile } from './logic';
import { STRINGS } from './strings';

export const W = 360;
export const H = 580;
const LONG = 36;
const SHORT = 18;
const ROW_GAP = 46;
const LEFT = 12;
const RIGHT = W - 12;
const BOARD_TOP = 64;
const BOARD_BOTTOM = 306;
const HAND_TOP = 384;
const HW = 32;
const HH = 60;
const HGAP = 6;
const PER_ROW = 9;
const BTN_Y = 526;
const BTN_A: Btn = { x: 24, y: BTN_Y, w: 150, h: 44 };
const BTN_B: Btn = { x: W - 174, y: BTN_Y, w: 150, h: 44 };
const BTN_MID: Btn = { x: W / 2 - 90, y: BTN_Y, w: 180, h: 44 };

const PIPS: Record<number, [number, number][]> = {
  0: [],
  1: [[0, 0]],
  2: [
    [-1, -1],
    [1, 1],
  ],
  3: [
    [-1, -1],
    [0, 0],
    [1, 1],
  ],
  4: [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ],
  5: [
    [-1, -1],
    [1, -1],
    [0, 0],
    [-1, 1],
    [1, 1],
  ],
  6: [
    [-1, -1],
    [1, -1],
    [-1, 0],
    [1, 0],
    [-1, 1],
    [1, 1],
  ],
};

/** Pips for value v in a square half centred at (cx, cy); `turn` rotates the 6 and 2/3 patterns. */
function drawPips(g: CanvasRenderingContext2D, cx: number, cy: number, half: number, v: number, vertical: boolean) {
  const q = half * 0.28;
  const r = Math.max(1.6, half * 0.12);
  g.fillStyle = '#111827';
  for (const [dx, dy] of PIPS[v] ?? []) {
    const [x, y] = vertical ? [dx, dy] : [dy, dx];
    g.beginPath();
    g.arc(cx + x * q, cy + y * q, r, 0, Math.PI * 2);
    g.fill();
  }
}

/** A tile centred at (x, y); `horizontal` puts `first` on the left, else on top. */
function drawTile(g: CanvasRenderingContext2D, x: number, y: number, first: number, second: number, horizontal: boolean, long: number, opts: { glow?: string; faceDown?: boolean; lift?: number } = {}) {
  const w = horizontal ? long : long / 2;
  const h = horizontal ? long / 2 : long;
  const yy = y - (opts.lift ?? 0);
  g.fillStyle = 'rgba(0,0,0,0.3)';
  roundRectPath(g, x - w / 2, yy - h / 2 + 2, w, h, 4);
  g.fill();
  roundRectPath(g, x - w / 2, yy - h / 2, w, h, 4);
  g.fillStyle = opts.faceDown ? '#1e3a8a' : '#f8f5ec';
  g.fill();
  g.strokeStyle = opts.glow ?? (opts.faceDown ? '#3b82f6' : '#a8a29e');
  g.lineWidth = opts.glow ? 2.5 : 1;
  g.stroke();
  if (opts.faceDown) return;
  g.strokeStyle = '#a8a29e';
  g.lineWidth = 1;
  g.beginPath();
  if (horizontal) {
    g.moveTo(x, yy - h / 2 + 3);
    g.lineTo(x, yy + h / 2 - 3);
  } else {
    g.moveTo(x - w / 2 + 3, yy);
    g.lineTo(x + w / 2 - 3, yy);
  }
  g.stroke();
  const half = long / 2;
  if (horizontal) {
    drawPips(g, x - half / 2, yy, half, first, false);
    drawPips(g, x + half / 2, yy, half, second, false);
  } else {
    drawPips(g, x, yy - half / 2, half, first, true);
    drawPips(g, x, yy + half / 2, half, second, true);
  }
}

interface Spot {
  x: number;
  y: number;
  first: number;
  second: number;
  horizontal: boolean;
}

/** Lay the line of play out as a snake, centred in the board area. */
function layout(line: { a: number; b: number }[]): Spot[] {
  const raw: Spot[] = [];
  let x = LEFT;
  let row = 0;
  let dir = 1;
  for (const t of line) {
    const dbl = t.a === t.b;
    const len = dbl ? SHORT : LONG;
    if ((dir > 0 && x + len > RIGHT) || (dir < 0 && x - len < LEFT)) {
      row++;
      dir = -dir;
      x = dir > 0 ? LEFT : RIGHT;
    }
    const cx = x + (dir * len) / 2;
    // Going left, the tile's left-facing value is on the right.
    raw.push({ x: cx, y: row * ROW_GAP, first: dir > 0 ? t.a : t.b, second: dir > 0 ? t.b : t.a, horizontal: !dbl });
    x += dir * len;
  }
  const rows = row + 1;
  // Centre a single short row; centre all rows vertically.
  let dx = 0;
  if (rows === 1 && raw.length) dx = (LEFT + RIGHT) / 2 - (LEFT + x) / 2;
  const dy = (BOARD_TOP + BOARD_BOTTOM) / 2 - ((rows - 1) * ROW_GAP) / 2;
  return raw.map((s) => ({ ...s, x: s.x + dx, y: s.y + dy }));
}

type Phase = 'play' | 'cover' | 'roundOver' | 'over';

export default function createDominoes(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const rng = createRng();
  let opp = toOpponent(ctx.variant());
  let r: Round = deal(rng, null);
  let match: [number, number] = [0, 0];
  let phase: Phase = 'play';
  let last: Result = { over: false };
  let lastWinner: Player | null = null;
  /** A tile that fits both ends, waiting for the end choice. */
  let choosing: Tile | null = null;
  let fresh: Tile | null = null;
  let focus = 0;
  let keyboard = false;
  let think = -1;
  let msg = '';
  let msgT = 0;
  let endT = -1;
  let score = 0;
  const tapper = createTapper(14);

  const human = (p: Player) => !opp.vsCpu || p === 0;
  /** Whose hand is face up at the bottom. */
  const viewer = (): Player => (opp.vsCpu ? 0 : r.turn);
  const say = (m: string, t = 1.6) => {
    msg = m;
    msgT = t;
  };
  const name = (p: Player) => (opp.vsCpu ? (p === 0 ? S.you : S.cpu) : S.player(p));
  const status = () => ctx.onStatus?.(S.status(match[0], match[1], opp.vsCpu));

  const handSpots = (hand: Tile[]) => {
    const rows = Math.ceil(hand.length / PER_ROW) || 1;
    return hand.map((t, k) => {
      const row = Math.floor(k / PER_ROW);
      const inRow = row < rows - 1 ? PER_ROW : hand.length - row * PER_ROW;
      const width = inRow * HW + (inRow - 1) * HGAP;
      const x = W / 2 - width / 2 + (k % PER_ROW) * (HW + HGAP) + HW / 2;
      return { t, x, y: HAND_TOP + HH / 2 + row * (HH + 8) };
    });
  };

  const afterAction = () => {
    const res = result(r);
    choosing = null;
    if (res.over) {
      last = res;
      if (res.winner !== null) match[res.winner] += res.points;
      lastWinner = res.winner;
      status();
      const good = !opp.vsCpu || res.winner === 0;
      beep(ctx.settings.sound, good ? 880 : 220, 220, good ? 'triangle' : 'sawtooth', 0.04);
      if (match[0] >= TARGET || match[1] >= TARGET) {
        phase = 'over';
        const won = match[0] > match[1];
        score = opp.vsCpu ? match[0] + (won ? WIN_BONUS[opp.level] : 0) : 0;
        ctx.onScore(score);
        endT = 0;
        if (won || !opp.vsCpu) haptic(ctx.settings.vibration, [20, 40, 20, 40, 40]);
      } else phase = 'roundOver';
      return;
    }
    focus = 0;
    if (!human(r.turn)) think = 0;
    else if (!opp.vsCpu) phase = 'cover';
  };

  const doPlay = (m: Move) => {
    play(r, m);
    fresh = null;
    beep(ctx.settings.sound, isDouble(m.tile) ? 520 : 400, 45, 'triangle', 0.04);
    haptic(ctx.settings.vibration, 10);
    afterAction();
  };

  const doDraw = () => {
    const t = draw(r);
    if (t) {
      fresh = t;
      beep(ctx.settings.sound, 300, 30, 'square', 0.025);
    }
    return t;
  };

  const doPass = () => {
    say(S.passed(name(r.turn)));
    pass(r);
    afterAction();
  };

  /** Human picks a tile from their hand. */
  const pickTile = (t: Tile) => {
    const options = movesFor(r).filter((m) => sameTile(m.tile, t));
    if (!options.length) {
      say(r.mustLead ? S.mustLead : S.noFit, 1.2);
      beep(ctx.settings.sound, 160, 60, 'sawtooth', 0.03);
      return;
    }
    if (options.length === 1) return doPlay(options[0]!);
    choosing = t;
    focus = 0;
  };

  const humanButtons = (): { btn: Btn; label: string; act: () => void; enabled: boolean }[] => {
    if (phase === 'roundOver') return [{ btn: BTN_MID, label: S.nextRound, act: nextRound, enabled: true }];
    if (phase === 'cover') return [{ btn: BTN_MID, label: S.show, act: () => (phase = 'play'), enabled: true }];
    if (phase !== 'play' || !human(r.turn) || think >= 0) return [];
    if (choosing) {
      const e = ends(r)!;
      return [
        { btn: BTN_A, label: S.leftEnd(e[0]), act: () => doPlay({ tile: choosing!, end: 'L' }), enabled: true },
        { btn: BTN_B, label: S.rightEnd(e[1]), act: () => doPlay({ tile: choosing!, end: 'R' }), enabled: true },
      ];
    }
    const stuck = !movesFor(r).length;
    if (!stuck) return [];
    return r.boneyard.length ? [{ btn: BTN_MID, label: S.draw(r.boneyard.length), act: () => void doDraw(), enabled: true }] : [{ btn: BTN_MID, label: S.pass, act: doPass, enabled: true }];
  };

  const nextRound = () => {
    const leader: Player = lastWinner ?? other(r.turn);
    r = deal(rng, leader);
    phase = 'play';
    last = { over: false };
    fresh = null;
    choosing = null;
    focus = 0;
    say(S.leads(name(leader)), 1.4);
    if (!human(r.turn)) think = 0;
    else if (!opp.vsCpu) phase = 'cover';
  };

  const update = (dt: number) => {
    if (msgT > 0) msgT -= dt;
    if (think >= 0) {
      think += dt;
      if (think > 0.75) {
        think = -1;
        const moves = movesFor(r);
        if (moves.length) doPlay(chooseMove(r, opp.level, rng));
        else if (r.boneyard.length) {
          doDraw();
          say(S.cpuDraws, 0.8);
          think = 0.4; // look again shortly
        } else doPass();
      }
    }
    if (endT >= 0) {
      endT += dt;
      if (endT > 2.6) {
        endT = -1;
        loop.stop();
        render();
        ctx.onShareText?.(S.share(match[0], match[1], opp.vsCpu));
        ctx.onGameOver(score);
      }
    }
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    g.fillStyle = palette.bg;
    g.fillRect(0, 0, W, H);

    // Header: the other hand face down, match score.
    const me = viewer();
    const them = other(me);
    g.textBaseline = 'middle';
    g.textAlign = 'left';
    g.fillStyle = palette.muted;
    g.font = '600 12px system-ui, sans-serif';
    g.fillText(name(them), 14, 14);
    const back = r.hands[them].length;
    for (let k = 0; k < back; k++) drawTile(g, 20 + k * 13, 36, 0, 0, false, 22, { faceDown: true });
    g.textAlign = 'right';
    g.fillStyle = palette.text;
    g.font = '800 15px ui-monospace, Menlo, monospace';
    g.fillText(`${match[0]} – ${match[1]}`, W - 14, 18);
    g.fillStyle = palette.muted;
    g.font = '600 11px system-ui, sans-serif';
    g.fillText(S.to(TARGET), W - 14, 38);
    g.textBaseline = 'alphabetic';

    // Table.
    roundRectPath(g, 6, BOARD_TOP - 14, W - 12, BOARD_BOTTOM - BOARD_TOP + 28, 12);
    g.fillStyle = '#14532d';
    g.fill();
    const spots = layout(r.line);
    const e = ends(r);
    spots.forEach((s, k) => {
      const atEnd = choosing && (k === 0 || k === spots.length - 1);
      drawTile(g, s.x, s.y, s.first, s.second, s.horizontal, LONG, { glow: atEnd ? palette.amber : undefined });
    });
    if (choosing && spots.length) {
      g.fillStyle = palette.amber;
      g.font = '800 12px system-ui, sans-serif';
      g.textAlign = 'center';
      const a = spots[0]!;
      const z = spots[spots.length - 1]!;
      g.fillText(S.leftShort, a.x, a.y - 16);
      g.fillText(S.rightShort, z.x, z.y - 16);
    }
    if (!r.line.length) {
      g.fillStyle = 'rgba(230,237,247,0.5)';
      g.font = '600 13px system-ui, sans-serif';
      g.textAlign = 'center';
      g.fillText(S.emptyTable, W / 2, (BOARD_TOP + BOARD_BOTTOM) / 2);
    }

    // Info line.
    g.textAlign = 'center';
    g.font = '700 14px system-ui, sans-serif';
    let line: string;
    if (msgT > 0) line = msg;
    else if (phase === 'roundOver' || phase === 'over') {
      const res = last as Extract<Result, { over: true }>;
      line = res.winner === null ? S.blockedTie : res.blocked ? S.blockedWin(name(res.winner), res.points) : S.domino(name(res.winner), res.points);
      if (phase === 'over') line = match[0] === match[1] ? S.matchTie : S.matchWin(name(match[0] > match[1] ? 0 : 1));
    } else if (think >= 0) line = S.thinking;
    else if (choosing) line = S.whichEnd;
    else if (phase === 'cover') line = S.passTo(name(r.turn));
    else if (r.mustLead) line = S.lead;
    else if (!movesFor(r).length) line = r.boneyard.length ? S.mustDraw : S.mustPass;
    else line = opp.vsCpu ? S.yourTurn : S.sideTurn(name(r.turn));
    g.fillStyle = msgT > 0 || phase !== 'play' ? palette.amber : palette.text;
    g.fillText(line, W / 2, BOARD_BOTTOM + 34);
    g.fillStyle = palette.muted;
    g.font = '600 11px system-ui, sans-serif';
    g.fillText(`${S.boneyard(r.boneyard.length)}${e ? ` · ${S.ends(e[0], e[1])}` : ''}`, W / 2, BOARD_BOTTOM + 52);

    // Hand.
    const hidden = phase === 'cover';
    const playable = human(r.turn) && phase === 'play' && think < 0 ? movesFor(r) : [];
    handSpots(r.hands[me]).forEach(({ t, x, y }, k) => {
      const can = playable.some((m) => sameTile(m.tile, t));
      const sel = choosing && sameTile(choosing, t);
      const focused = keyboard && !choosing && focus === k && phase === 'play';
      const glow = sel ? palette.amber : focused ? palette.amber : can ? palette.cyan : fresh && sameTile(fresh, t) ? palette.violet : undefined;
      g.globalAlpha = !hidden && playable.length && !can && !sel ? 0.55 : 1;
      drawTile(g, x, y, t[0], t[1], false, HH, { glow, faceDown: hidden, lift: sel || (can && !choosing) ? 4 : 0 });
      g.globalAlpha = 1;
    });

    humanButtons().forEach((b, k) => drawButton(g, b.btn, b.label, { state: 'selected', focus: keyboard && (choosing ? focus === k : true), font: '700 15px system-ui, sans-serif' }));
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    opp = toOpponent(ctx.variant());
    r = deal(rng, null);
    match = [0, 0];
    last = { over: false };
    lastWinner = null;
    choosing = null;
    fresh = null;
    focus = 0;
    think = -1;
    endT = -1;
    score = 0;
    phase = 'play';
    tapper.cancel();
    say(S.leads(name(r.turn)), 1.6);
    if (!human(r.turn)) think = 0;
    else if (!opp.vsCpu) phase = 'cover';
    ctx.onScore(0);
    status();
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    (window as unknown as { __dominoes?: () => { r: Round; phase: Phase; match: [number, number] } }).__dominoes = () => ({ r, phase, match });
  }

  return {
    start: () => loop.start(),
    pause() {
      tapper.cancel();
      loop.stop();
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (phase === 'over') return;
      const buttons = humanButtons();
      if (a.type === 'pointer') {
        const tap = tapper.handle(a);
        if (!tap) return;
        keyboard = false;
        const { x, y } = tap.down;
        const b = buttons.find((bt) => hit(bt.btn, x, y));
        if (b) return b.act();
        if (phase !== 'play' || !human(r.turn) || think >= 0) return;
        const spot = handSpots(r.hands[viewer()]).find((s) => Math.abs(s.x - x) <= HW / 2 + 2 && Math.abs(s.y - y) <= HH / 2 + 4);
        if (spot) {
          if (choosing && sameTile(choosing, spot.t)) choosing = null;
          else pickTile(spot.t);
        } else if (choosing) choosing = null;
        return;
      }
      if (a.type === 'direction' && a.pressed) {
        keyboard = true;
        const n = choosing ? 2 : r.hands[viewer()].length;
        if (a.dir === 'left') focus = (focus + n - 1) % n;
        else if (a.dir === 'right') focus = (focus + 1) % n;
        else if (!choosing && (a.dir === 'up' || a.dir === 'down')) focus = Math.max(0, Math.min(n - 1, focus + (a.dir === 'down' ? PER_ROW : -PER_ROW)));
      } else if (a.type === 'primary') {
        const wasKeyboard = keyboard;
        keyboard = true;
        if (choosing) return buttons[focus]?.act();
        if (buttons.length === 1) return buttons[0]!.act();
        if (wasKeyboard && phase === 'play' && human(r.turn) && think < 0) {
          const t = r.hands[viewer()][focus];
          if (t) pickTile(t);
        }
      } else if (a.type === 'digit' && choosing) {
        if (a.value === 1 || a.value === 2) buttons[a.value - 1]?.act();
        else if (a.value === 0) choosing = null;
      }
    },
    dispose: () => loop.stop(),
  };
}
