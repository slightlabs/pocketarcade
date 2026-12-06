import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { palette, prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { createTapper } from '../shared/ui';
import { drawKeyboard, keyAt, layoutKeyboard, type KeyStyle } from '../shared/keyboard';
import {
  LETTERS,
  TRIES,
  createFiveState,
  dailyAnswer,
  dayNumber,
  eraseLetter,
  letterMarks,
  shareGrid,
  submitGuess,
  typeLetter,
  unpack,
  type FiveState,
  type Mark,
} from './logic';
import { STRINGS } from './strings';

export const W = 360;
export const H = 600;
const TILE = 52;
const GAP = 7;
const GRID_X = (W - (LETTERS * TILE + (LETTERS - 1) * GAP)) / 2;
const GRID_Y = 14;
const MSG_Y = GRID_Y + TRIES * (TILE + GAP) + 16;
const KEYS = layoutKeyboard(6, MSG_Y + 20, W - 12, 56, 6);
/** Seconds for each tile to turn over after a guess. */
const FLIP = 0.22;

const COLORS: Record<Mark, { fill: string; text: string; mark: string }> = {
  hit: { fill: '#0f9f8f', text: '#ffffff', mark: '●' },
  near: { fill: '#d4a017', text: '#1a1200', mark: '○' },
  miss: { fill: '#1e2b4d', text: '#7d8db0', mark: '' },
};

interface Words {
  answers: string[];
  valid: Set<string>;
}
let cached: Promise<Words> | null = null;
const loadWords = () =>
  (cached ??= import('../shared/words-en5').then((m) => {
    const answers = unpack(m.ANSWERS);
    return { answers, valid: new Set([...answers, ...unpack(m.EXTRA)]) };
  }));

export default function createDailyFive(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  let words: Words | null = null;
  let s: FiveState = createFiveState('');
  let msg = '';
  let msgT = 0;
  let shake = 0;
  /** Row being revealed and time since its guess. */
  let flip: { row: number; t: number } | null = null;
  let pressed: string | null = null;
  let endT = -1;
  const tapper = createTapper(20);

  const pickAnswer = (w: Words) => {
    const list = S.answers ? unpack(S.answers) : w.answers;
    if (ctx.daily) return dailyAnswer(list, ctx.daily);
    return list[Math.floor(Math.random() * list.length)]!;
  };
  const isWord = (g: string) => !S.checkWords || !words || words.valid.has(g) || g.endsWith('S');

  const status = () => ctx.onStatus?.(s.won || s.lost ? '' : S.status(Math.min(s.guesses.length + 1, TRIES), TRIES));
  const say = (text: string, t = 1.6) => {
    msg = text;
    msgT = t;
  };

  const finishedFlip = () => !flip || flip.t > FLIP * LETTERS + 0.15;

  const press = (key: string) => {
    if (s.won || s.lost || !words || !finishedFlip()) return;
    const sound = ctx.settings.sound;
    if (key === 'BACK') {
      if (eraseLetter(s)) beep(sound, 300, 25, 'square', 0.03);
    } else if (key === 'ENTER') {
      const res = submitGuess(s, isWord);
      if (!res.ok) {
        if (res.reason === 'over') return;
        say(res.reason === 'short' ? S.short : S.unknown);
        shake = ctx.settings.reducedMotion ? 0 : 0.35;
        beep(sound, 160, 120, 'sawtooth', 0.04);
        haptic(ctx.settings.vibration, 40);
        return;
      }
      flip = { row: s.guesses.length - 1, t: ctx.settings.reducedMotion ? FLIP * LETTERS : 0 };
      if (s.won || s.lost) endT = 0;
      status();
    } else if (typeLetter(s, key)) beep(sound, 520, 20, 'square', 0.025);
  };

  const update = (dt: number) => {
    if (msgT > 0) msgT -= dt;
    if (shake > 0) shake = Math.max(0, shake - dt);
    if (flip && !finishedFlip()) {
      const before = Math.floor(flip.t / FLIP);
      flip.t += dt;
      const after = Math.floor(flip.t / FLIP);
      if (after > before && after <= LETTERS) {
        const m = s.marks[flip.row]![after - 1]!;
        beep(ctx.settings.sound, m === 'hit' ? 660 : m === 'near' ? 520 : 330, 50, 'triangle', 0.035);
      }
      if (finishedFlip()) {
        if (s.won) {
          say(S.won[s.guesses.length - 1]!, 99);
          beep(ctx.settings.sound, 988, 260, 'triangle');
          haptic(ctx.settings.vibration, [20, 40, 20, 40, 40]);
          ctx.onScore(s.score);
        } else if (s.lost) say(S.lost(s.answer), 99);
      }
    }
    if (endT >= 0 && finishedFlip()) {
      endT += dt;
      if (endT > 1.6) {
        endT = -1;
        loop.stop();
        render();
        if (ctx.daily) ctx.onShareText?.(`${S.share(dayNumber(ctx.daily) + 1, s.won ? String(s.guesses.length) : 'X')}\n${shareGrid(s)}`);
        else ctx.onShareText?.(`Daily Five ${s.won ? s.guesses.length : 'X'}/6\n${shareGrid(s)}`);
        ctx.onGameOver(s.score);
      }
    }
  };

  const drawTile = (g: CanvasRenderingContext2D, x: number, y: number, letter: string, mark: Mark | null, squash: number) => {
    const h = TILE * squash;
    const ty = y + (TILE - h) / 2;
    if (mark) {
      g.fillStyle = COLORS[mark].fill;
      roundRectPath(g, x, ty, TILE, h, 8);
      g.fill();
    } else {
      g.fillStyle = '#0f1c3d';
      roundRectPath(g, x, ty, TILE, h, 8);
      g.fill();
      g.strokeStyle = letter ? '#5f79ad' : '#26375f';
      g.lineWidth = 2;
      g.stroke();
    }
    if (!letter || squash < 0.2) return;
    g.save();
    g.translate(x + TILE / 2, y + TILE / 2);
    g.scale(1, squash);
    g.fillStyle = mark ? COLORS[mark].text : palette.text;
    g.font = '800 26px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(letter, 0, 1);
    if (mark && COLORS[mark].mark) {
      g.font = '700 9px system-ui, sans-serif';
      g.fillText(COLORS[mark].mark, 0, TILE / 2 - 8);
    }
    g.restore();
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    g.fillStyle = palette.bg;
    g.fillRect(0, 0, W, H);

    for (let r = 0; r < TRIES; r++) {
      const isCurrent = r === s.guesses.length;
      const word = r < s.guesses.length ? s.guesses[r]! : isCurrent ? s.current : '';
      const dx = isCurrent && shake > 0 ? Math.sin(shake * 60) * 6 * (shake / 0.35) : 0;
      for (let i = 0; i < LETTERS; i++) {
        const x = GRID_X + i * (TILE + GAP) + dx;
        const y = GRID_Y + r * (TILE + GAP);
        let mark: Mark | null = r < s.guesses.length ? s.marks[r]![i]! : null;
        let squash = 1;
        if (flip && flip.row === r) {
          const p = (flip.t - i * FLIP) / FLIP;
          if (p < 0) mark = null;
          else if (p < 1) {
            squash = Math.abs(Math.cos(p * Math.PI));
            if (p < 0.5) mark = null;
          }
        }
        drawTile(g, x, y, word[i] ?? '', mark, squash);
      }
    }

    g.textAlign = 'center';
    g.font = '600 14px system-ui, sans-serif';
    if (!words) {
      g.fillStyle = palette.muted;
      g.fillText(S.loading, W / 2, MSG_Y + 4);
    } else if (msgT > 0) {
      g.fillStyle = s.won ? palette.amber : s.lost ? palette.text : palette.red;
      g.font = s.won || s.lost ? '800 16px system-ui, sans-serif' : '600 14px system-ui, sans-serif';
      g.fillText(msg, W / 2, MSG_Y + 4);
    } else if (!s.guesses.length && !s.current) {
      g.fillStyle = palette.muted;
      g.fillText(ctx.daily ? S.puzzle(dayNumber(ctx.daily) + 1) : S.hint, W / 2, MSG_Y + 4);
    }

    // Keyboard colours only show letters whose tiles have turned over.
    const shown = createFiveState(s.answer);
    const done = flip && !finishedFlip() ? flip.row : s.guesses.length;
    shown.guesses = s.guesses.slice(0, done);
    shown.marks = s.marks.slice(0, done);
    const marks = letterMarks(shown);
    drawKeyboard(
      g,
      KEYS,
      { enter: S.enter },
      (k): KeyStyle | null => {
        const m = marks.get(k);
        return m ? { fill: COLORS[m].fill, text: COLORS[m].text, mark: COLORS[m].mark } : null;
      },
      pressed,
    );
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    s = createFiveState(words ? pickAnswer(words) : '');
    msg = '';
    msgT = 0;
    flip = null;
    shake = 0;
    endT = -1;
    pressed = null;
    tapper.cancel();
    ctx.onScore(0);
    status();
    render();
  };
  reset();
  void loadWords().then((w) => {
    words = w;
    if (!s.answer) s.answer = pickAnswer(w);
    render();
  });

  if (import.meta.env.DEV) {
    (window as unknown as { __fiveState?: () => FiveState }).__fiveState = () => s;
  }

  return {
    start: () => loop.start(),
    pause() {
      pressed = null;
      tapper.cancel();
      loop.stop();
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (a.type === 'letter') press(a.letter);
      else if (a.type === 'primary') press('ENTER');
      else if (a.type === 'digit' && a.erase) press('BACK');
      else if (a.type === 'pointer') {
        if (a.phase === 'down') pressed = keyAt(KEYS, a.x, a.y);
        const tap = tapper.handle(a);
        if (a.phase === 'up') {
          const k = tap ? keyAt(KEYS, tap.down.x, tap.down.y) : null;
          pressed = null;
          if (k) press(k);
        }
      }
    },
    dispose: () => loop.stop(),
  };
}
