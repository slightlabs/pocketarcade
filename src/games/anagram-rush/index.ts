import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { palette, prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { createRng } from '../shared/math';
import { dailyRng } from '../shared/daily';
import { toDifficulty } from '../shared/difficulty';
import { createTapper, drawButton, hit, type Btn } from '../shared/ui';
import { unpack } from '../daily-five/logic';
import {
  MIN,
  SIZE,
  finishRound,
  makeDictionary,
  pick,
  pickLetter,
  seedOrder,
  shuffleTiles,
  startRound,
  submit,
  tick,
  unpick,
  word,
  type Dictionary,
  type RushState,
} from './logic';
import { STRINGS } from './strings';

export const W = 360;
export const H = 600;
const LIST_Y = 44;
const LIST_H = 252;
const COL_W = (W - 16) / 4;
const LINE = 15;
const WORD_Y = 312;
const TILE = 50;
const TILE_GAP = 8;
const TILE_X = (W - (SIZE * TILE + (SIZE - 1) * TILE_GAP)) / 2;
const TILE_Y = 380;
const SHUFFLE: Btn = { x: 14, y: 452, w: 104, h: 46 };
const ERASE: Btn = { x: 128, y: 452, w: 104, h: 46 };
const ENTER: Btn = { x: 242, y: 452, w: 104, h: 46 };
const NEXT: Btn = { x: 60, y: 516, w: 240, h: 48 };

let cached: Promise<Dictionary> | null = null;
const loadWords = () =>
  (cached ??= Promise.all([import('../shared/words-anagram'), import('../shared/words-en4'), import('../shared/words-en5')]).then(([a, f4, f5]) =>
    makeDictionary(unpack(a.THREE, 3), [...unpack(f4.COMMON, 4), ...unpack(f4.EXTRA, 4)], [...unpack(f5.ANSWERS), ...unpack(f5.EXTRA)], unpack(a.SEEDS, 6)),
  ));

const tileRect = (i: number): Btn => ({ x: TILE_X + i * (TILE + TILE_GAP), y: TILE_Y, w: TILE, h: TILE });
const fmt = (t: number) => {
  const c = Math.ceil(t);
  return `${Math.floor(c / 60)}:${String(c % 60).padStart(2, '0')}`;
};

export default function createAnagramRush(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  let dict: Dictionary | null = null;
  let s: RushState | null = null;
  let order: string[] = [];
  let rng = createRng();
  /** Mixing the tiles has its own, so it never changes the rounds to come. */
  const mixRng = createRng();
  let msg = '';
  let msgT = 0;
  let msgGood = false;
  let shake = 0;
  let endT = -1;
  let focus = -1;
  const tapper = createTapper(16);

  const difficulty = () => (ctx.daily ? 'normal' : toDifficulty(ctx.variant()));
  const newRun = (d: Dictionary) => {
    rng = ctx.daily ? dailyRng(ctx.daily, 'anagram-rush') : createRng(ctx.seed?.());
    order = seedOrder(d.seeds, rng);
    return startRound(d, order[0]!, rng, null, difficulty());
  };
  const status = () => {
    if (!s) return;
    ctx.onStatus?.(S.status(s.round, s.found.length, s.possible.length));
  };
  const say = (text: string, good: boolean, t = 1.4) => {
    msg = text;
    msgGood = good;
    msgT = t;
  };
  const busy = () => !s || s.over || endT >= 0;

  const enter = () => {
    if (busy() || !dict) return;
    const sound = ctx.settings.sound;
    const res = submit(s!, dict);
    if (!res.ok) {
      if (res.reason === 'over') return;
      say(S.errors[res.reason], false);
      shake = ctx.settings.reducedMotion ? 0 : 0.3;
      beep(sound, 170, 110, 'sawtooth', 0.04);
      haptic(ctx.settings.vibration, 35);
      return;
    }
    ctx.onScore(s!.score);
    status();
    if (res.unlocked) {
      say(S.unlocked, true, 2.2);
      beep(sound, 988, 260, 'triangle');
      haptic(ctx.settings.vibration, [20, 40, 30]);
    } else {
      say(`${res.word} +${res.points}`, true, 1);
      beep(sound, 520 + res.word.length * 90, 70, 'triangle', 0.045);
    }
  };

  const nextRound = () => {
    if (!s || !dict || !s.unlocked || endT >= 0) return;
    const bonus = finishRound(s);
    ctx.onScore(s.score);
    s = startRound(dict, order[s.round % order.length]!, rng, s, difficulty());
    say(bonus ? S.bonus(bonus) : S.round(s.round), true, 1.6);
    beep(ctx.settings.sound, 660, 120, 'triangle');
    status();
  };

  const shuffle = () => {
    if (busy()) return;
    s!.tiles = shuffleTiles(s!.tiles, mixRng);
    s!.picked = [];
    beep(ctx.settings.sound, 400, 40, 'triangle', 0.03);
  };

  const update = (dt: number) => {
    if (msgT > 0) msgT -= dt;
    if (shake > 0) shake = Math.max(0, shake - dt);
    if (!s) return;
    if (endT >= 0) {
      endT += dt;
      if (endT > 2.2) {
        endT = -1;
        loop.stop();
        render();
        ctx.onShareText?.(S.share(s.score, s.round));
        ctx.onGameOver(s.score);
      }
      return;
    }
    const before = Math.ceil(s.time);
    const res = tick(s, dt);
    if (s.time <= 10 && Math.ceil(s.time) < before && s.time > 0) beep(ctx.settings.sound, 880, 30, 'square', 0.025);
    if (res === 'next') nextRound();
    else if (res === 'over') {
      endT = 0;
      say(S.missed(s.seed), false, 99);
      beep(ctx.settings.sound, 220, 300, 'sawtooth', 0.04);
    }
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    g.fillStyle = palette.bg;
    g.fillRect(0, 0, W, H);
    g.textAlign = 'center';
    if (!s) {
      g.fillStyle = palette.muted;
      g.font = '600 15px system-ui, sans-serif';
      g.fillText(S.loading, W / 2, H / 3);
      return;
    }

    // Clock.
    const frac = s.time / s.limit;
    g.fillStyle = '#16264d';
    roundRectPath(g, 12, 10, W - 24, 10, 5);
    g.fill();
    g.fillStyle = s.unlocked ? palette.cyan : frac < 0.2 ? palette.red : palette.amber;
    roundRectPath(g, 12, 10, (W - 24) * frac, 10, 5);
    g.fill();
    g.font = '700 13px ui-monospace, Menlo, monospace';
    g.fillStyle = palette.text;
    g.textAlign = 'left';
    g.fillText(S.roundLabel(s.round), 12, 38);
    g.textAlign = 'right';
    g.fillText(fmt(s.time), W - 12, 38);
    g.textAlign = 'center';
    g.fillStyle = s.unlocked ? palette.cyan : palette.muted;
    g.font = '600 12px system-ui, sans-serif';
    g.fillText(s.unlocked ? S.unlockedShort : S.goal, W / 2, 38);

    // Found words in columns by length; slots show how many are left.
    const reveal = s.over;
    for (let len = MIN; len <= SIZE; len++) {
      const x = 8 + (len - MIN) * COL_W;
      const all = s.possible.filter((w) => w.length === len);
      const got = s.found.filter((w) => w.length === len);
      g.fillStyle = 'rgba(255,255,255,0.04)';
      roundRectPath(g, x + 2, LIST_Y + 6, COL_W - 4, LIST_H, 8);
      g.fill();
      g.fillStyle = len === SIZE ? palette.amber : palette.muted;
      g.font = '700 11px system-ui, sans-serif';
      g.fillText(S.column(len, got.length, all.length), x + COL_W / 2, LIST_Y + 22);
      const shown = reveal ? all : got;
      const room = Math.floor((LIST_H - 26) / LINE);
      g.font = '700 12px ui-monospace, Menlo, monospace';
      shown.slice(0, shown.length > room ? room - 1 : room).forEach((w, k) => {
        g.fillStyle = got.includes(w) ? palette.text : '#61739a';
        g.fillText(w, x + COL_W / 2, LIST_Y + 40 + k * LINE);
      });
      if (shown.length > room) {
        g.fillStyle = palette.muted;
        g.fillText(`+${shown.length - room + 1}`, x + COL_W / 2, LIST_Y + 40 + (room - 1) * LINE);
      }
    }

    // The word being built.
    const w = word(s);
    const dx = shake > 0 ? Math.sin(shake * 60) * 6 * (shake / 0.3) : 0;
    if (msgT > 0 && !w) {
      g.fillStyle = msgGood ? palette.amber : palette.red;
      g.font = '800 18px system-ui, sans-serif';
      g.fillText(msg, W / 2 + dx, WORD_Y + 30);
    } else {
      const slot = 34;
      const x0 = (W - (SIZE * slot + (SIZE - 1) * 6)) / 2;
      for (let i = 0; i < SIZE; i++) {
        const x = x0 + i * (slot + 6) + dx;
        g.strokeStyle = i < w.length ? palette.cyan : '#26375f';
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(x, WORD_Y + 44);
        g.lineTo(x + slot, WORD_Y + 44);
        g.stroke();
        if (w[i]) {
          g.fillStyle = palette.text;
          g.font = '800 26px system-ui, sans-serif';
          g.fillText(w[i]!, x + slot / 2, WORD_Y + 36);
        }
      }
    }

    // Tiles.
    s.tiles.forEach((t, i) => {
      const r = tileRect(i);
      const used = s!.picked.includes(i);
      g.fillStyle = used ? '#101c3a' : '#f1e9d2';
      roundRectPath(g, r.x, r.y + (used ? 4 : 0), r.w, r.h, 10);
      g.fill();
      if (!used) {
        g.fillStyle = '#c9bd9c';
        roundRectPath(g, r.x, r.y + r.h - 6, r.w, 6, 3);
        g.fill();
      }
      if (focus === i) {
        g.strokeStyle = palette.amber;
        g.lineWidth = 3;
        roundRectPath(g, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 12);
        g.stroke();
      }
      g.fillStyle = used ? '#3a4a70' : '#1b1b2f';
      g.font = '800 26px system-ui, sans-serif';
      g.textBaseline = 'middle';
      g.fillText(t, r.x + r.w / 2, r.y + r.h / 2 + (used ? 5 : 0));
      g.textBaseline = 'alphabetic';
    });

    const locked = busy();
    const f = '700 15px system-ui, sans-serif';
    drawButton(g, SHUFFLE, S.shuffle, { state: locked ? 'disabled' : 'normal', font: f, key: '0' });
    drawButton(g, ERASE, '⌫', { state: locked || !s.picked.length ? 'disabled' : 'normal', font: '700 20px system-ui, sans-serif' });
    drawButton(g, ENTER, S.enter, { state: locked || s.picked.length < MIN ? 'disabled' : 'selected', font: f });
    if (s.unlocked && !s.over) drawButton(g, NEXT, S.next(Math.ceil(s.time) * 5), { state: 'good', font: f, key: '1' });
    else {
      g.fillStyle = palette.muted;
      g.font = '13px system-ui, sans-serif';
      g.fillText(s.over ? '' : S.tip, W / 2, NEXT.y + 28);
    }
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    s = dict ? newRun(dict) : null;
    msgT = 0;
    shake = 0;
    endT = -1;
    focus = -1;
    tapper.cancel();
    ctx.onScore(0);
    status();
    render();
  };
  reset();
  void loadWords().then((d) => {
    dict = d;
    if (!s) {
      s = newRun(d);
      status();
    }
    render();
  });

  if (import.meta.env.DEV) {
    (window as unknown as { __rushState?: () => RushState | null }).__rushState = () => s;
  }

  const tapAt = (x: number, y: number) => {
    if (busy()) return;
    focus = -1;
    for (let i = 0; i < SIZE; i++) {
      if (!hit(tileRect(i), x, y)) continue;
      const at = s!.picked.indexOf(i);
      if (at >= 0) s!.picked.splice(at, 1);
      else if (pick(s!, i)) beep(ctx.settings.sound, 500 + s!.picked.length * 40, 25, 'square', 0.025);
      return;
    }
    if (hit(SHUFFLE, x, y)) shuffle();
    else if (hit(ERASE, x, y)) unpick(s!);
    else if (hit(ENTER, x, y)) enter();
    else if (hit(NEXT, x, y)) nextRound();
    else if (y > WORD_Y && y < WORD_Y + 56) s!.picked = [];
  };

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
      if (busy()) return;
      if (a.type === 'letter') {
        if (pickLetter(s!, a.letter)) beep(ctx.settings.sound, 500 + s!.picked.length * 40, 25, 'square', 0.025);
      } else if (a.type === 'primary') {
        if (focus >= 0 && !s!.picked.includes(focus)) pick(s!, focus);
        else enter();
      } else if (a.type === 'digit') {
        if (a.erase) unpick(s!);
        else if (a.value === 0) shuffle();
        else if (a.value === 1) nextRound();
      } else if (a.type === 'direction' && a.pressed) {
        if (a.dir === 'left' || a.dir === 'right') focus = Math.max(0, Math.min(SIZE - 1, (focus < 0 ? 0 : focus) + (a.dir === 'left' ? -1 : 1)));
        else if (a.dir === 'down') unpick(s!);
      } else if (a.type === 'pointer') {
        const tap = tapper.handle(a);
        if (tap) tapAt(tap.down.x, tap.down.y);
      }
    },
    dispose: () => loop.stop(),
  };
}
