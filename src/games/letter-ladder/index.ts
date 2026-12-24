import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { palette, prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { createRng } from '../shared/math';
import { dailyRng } from '../shared/daily';
import { toDifficulty } from '../shared/difficulty';
import { createTapper, drawButton, hit, type Btn } from '../shared/ui';
import { drawKeyboard, keyAt, layoutKeyboard } from '../shared/keyboard';
import { unpack } from '../daily-five/logic';
import {
  LEN,
  backTo,
  changedAt,
  createLadderState,
  eraseLetter,
  ladder,
  nextLadder,
  steps,
  submitWord,
  typeLetter,
  takeHint,
  type LadderState,
  type StepResult,
} from './logic';
import { STRINGS } from './strings';

export const W = 360;
export const H = 600;
const TOP = 34;
const RUNG = 38;
const ROWS = 7; // rungs that fit between the header and the message line
const TILE = 34;
const WORD_X = (W - (LEN * TILE + (LEN - 1) * 6)) / 2;
const MSG_Y = TOP + ROWS * RUNG + 16;
const BTN_Y = MSG_Y + 14;
const BACK: Btn = { x: 12, y: BTN_Y, w: 108, h: 36 };
const HINT: Btn = { x: W - 120, y: BTN_Y, w: 108, h: 36 };
const KEYS = layoutKeyboard(6, BTN_Y + 50, W - 12, 56, 6);

interface Words {
  common: string[];
  commonSet: Set<string>;
  all: Set<string>;
}
let cached: Promise<Words> | null = null;
const loadWords = () =>
  (cached ??= import('../shared/words-en4').then((m) => {
    const common = unpack(m.COMMON, LEN);
    return { common, commonSet: new Set(common), all: new Set([...common, ...unpack(m.EXTRA, LEN)]) };
  }));

type Row = { kind: 'rung'; word: string; i: number } | { kind: 'gap' } | { kind: 'input' } | { kind: 'target' };

export default function createLetterLadder(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  let words: Words | null = null;
  let s: LadderState | null = null;
  let msg = '';
  let msgT = 0;
  let shake = 0;
  let pressed: string | null = null;
  /** Seconds the solved ladder has been showing. */
  let solvedT = -1;
  let endT = -1;
  const tapper = createTapper(16);

  const build = (w: Words) => {
    const rng = ctx.daily ? dailyRng(ctx.daily, 'letter-ladder') : createRng(ctx.seed?.());
    return createLadderState(w.common, rng, ctx.daily ? 'normal' : toDifficulty(ctx.variant()));
  };
  const isWord = (w: string) => !!words?.all.has(w);
  const status = () => {
    if (!s) return;
    ctx.onStatus?.(S.status(s.round + 1, s.ladders.length, ladder(s).par));
  };
  const say = (text: string, t = 1.6) => {
    msg = text;
    msgT = t;
  };
  const busy = () => !s || s.over || solvedT >= 0 || endT >= 0;

  const after = (res: StepResult) => {
    if (!s) return;
    const sound = ctx.settings.sound;
    if (!res.ok) {
      if (res.reason === 'over') return;
      say(S.errors[res.reason]);
      shake = ctx.settings.reducedMotion ? 0 : 0.35;
      beep(sound, 160, 120, 'sawtooth', 0.04);
      haptic(ctx.settings.vibration, 40);
      return;
    }
    if (res.solved) {
      const taken = steps(s);
      const par = ladder(s).par;
      say(`${taken <= par ? S.underPar(taken, par) : S.overPar(taken, par)} +${res.points}`, 99);
      beep(sound, 988, 240, 'triangle');
      haptic(ctx.settings.vibration, [20, 40, 30]);
      ctx.onScore(s.score);
      solvedT = 0;
    } else beep(sound, 440 + steps(s) * 40, 50, 'triangle', 0.04);
  };

  const press = (key: string) => {
    if (busy()) return;
    const sound = ctx.settings.sound;
    if (key === 'BACK') {
      if (eraseLetter(s!)) beep(sound, 300, 25, 'square', 0.03);
    } else if (key === 'ENTER') after(submitWord(s!, isWord));
    else if (typeLetter(s!, key)) beep(sound, 520, 20, 'square', 0.025);
  };
  const undo = () => {
    if (busy()) return;
    if (backTo(s!, s!.chain.length - 2)) beep(ctx.settings.sound, 260, 50, 'triangle', 0.04);
  };
  const hint = () => {
    if (busy() || !words) return;
    const res = takeHint(s!, words.commonSet, words.all);
    if (res) {
      say(S.hintUsed, 1.2);
      after(res);
    }
  };

  /** What to draw in each of the ladder's rows. */
  const rows = (): Row[] => {
    if (!s) return [];
    const solved = s.chain[s.chain.length - 1] === ladder(s).target;
    const rungs: Row[] = s.chain.map((word, i) => ({ kind: 'rung', word, i }));
    const tail: Row[] = solved ? [] : [{ kind: 'input' }, { kind: 'target' }];
    const room = ROWS - tail.length;
    if (rungs.length > room) rungs.splice(1, rungs.length - room + 1, { kind: 'gap' });
    return [...rungs, ...tail];
  };

  const update = (dt: number) => {
    if (msgT > 0) msgT -= dt;
    if (shake > 0) shake = Math.max(0, shake - dt);
    if (solvedT >= 0 && s) {
      solvedT += dt;
      if (solvedT > 1.8) {
        solvedT = -1;
        msgT = 0;
        if (nextLadder(s)) endT = 0;
        else status();
      }
    }
    if (endT >= 0 && s) {
      endT += dt;
      if (endT > 0.4) {
        endT = -1;
        loop.stop();
        render();
        const pars = s.points.filter((p, i) => p >= 100 * s!.ladders[i]!.par).length;
        ctx.onShareText?.(S.share(s.score, pars, s.ladders.length));
        ctx.onGameOver(s.score);
      }
    }
  };

  const drawWord = (g: CanvasRenderingContext2D, y: number, word: string, style: 'start' | 'rung' | 'target' | 'input', changed: number, dx = 0) => {
    for (let i = 0; i < LEN; i++) {
      const x = WORD_X + i * (TILE + 6) + dx;
      const fill = style === 'start' ? '#1f3f7a' : style === 'target' ? '#5b3d0b' : style === 'input' ? '#0f1c3d' : i === changed ? '#0f6f66' : '#1a2a52';
      g.fillStyle = fill;
      roundRectPath(g, x, y, TILE, TILE, 7);
      g.fill();
      if (style === 'input') {
        g.strokeStyle = i === s!.current.length ? palette.cyan : '#3a5285';
        g.lineWidth = 2;
        g.stroke();
      } else if (style === 'target') {
        g.strokeStyle = palette.amber;
        g.lineWidth = 1.5;
        g.stroke();
      }
      const ch = word[i] ?? '';
      if (!ch) continue;
      g.fillStyle = style === 'target' ? '#fde68a' : palette.text;
      g.font = '800 20px system-ui, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(ch, x + TILE / 2, y + TILE / 2 + 1);
      if (style === 'rung' && i === changed) {
        g.fillRect(x + TILE / 2 - 5, y + TILE - 5, 10, 2);
      }
    }
    g.textBaseline = 'alphabetic';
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
    const l = ladder(s);
    g.font = '600 13px system-ui, sans-serif';
    g.fillStyle = palette.muted;
    g.fillText(S.goal(l.start, l.target), W / 2, 20);

    // Rails.
    g.strokeStyle = '#26375f';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(WORD_X - 16, TOP);
    g.lineTo(WORD_X - 16, TOP + ROWS * RUNG - 4);
    g.moveTo(W - WORD_X + 16, TOP);
    g.lineTo(W - WORD_X + 16, TOP + ROWS * RUNG - 4);
    g.stroke();

    const solvedNow = s.chain[s.chain.length - 1] === l.target;
    rows().forEach((r, k) => {
      const y = TOP + k * RUNG;
      if (r.kind === 'gap') {
        g.fillStyle = palette.muted;
        g.font = '700 18px system-ui, sans-serif';
        g.fillText('⋮', W / 2, y + 24);
        return;
      }
      if (r.kind === 'input') {
        drawWord(g, y, s!.current, 'input', -1, shake > 0 ? Math.sin(shake * 60) * 6 * (shake / 0.35) : 0);
        return;
      }
      if (r.kind === 'target') {
        drawWord(g, y, l.target, 'target', -1);
        g.fillStyle = palette.amber;
        g.font = '700 11px system-ui, sans-serif';
        g.textAlign = 'left';
        g.fillText('★', W - WORD_X + 26, y + 22);
        g.textAlign = 'center';
        return;
      }
      const prev = r.i > 0 ? s!.chain[r.i - 1]! : r.word;
      const style = r.i === 0 ? 'start' : solvedNow && r.i === s!.chain.length - 1 ? 'target' : 'rung';
      drawWord(g, y, r.word, style, r.i > 0 ? changedAt(prev, r.word) : -1);
      // Step numbers on the left rail.
      g.fillStyle = palette.muted;
      g.font = '600 11px ui-monospace, Menlo, monospace';
      g.textAlign = 'right';
      g.fillText(String(r.i), WORD_X - 26, y + 22);
      g.textAlign = 'center';
    });

    // Messages under the ladder; the step count sits between the buttons.
    if (msgT > 0) {
      g.fillStyle = solvedT >= 0 ? palette.amber : msg === S.hintUsed ? palette.muted : palette.red;
      g.font = solvedT >= 0 ? '800 15px system-ui, sans-serif' : '600 14px system-ui, sans-serif';
      g.fillText(msg, W / 2, MSG_Y);
    }
    g.fillStyle = palette.muted;
    g.font = '600 13px system-ui, sans-serif';
    g.fillText(S.steps(steps(s), l.par), W / 2, BTN_Y + 23);
    const locked = busy();
    drawButton(g, BACK, S.back, { state: locked || s.chain.length < 2 ? 'disabled' : 'normal', font: '700 14px system-ui, sans-serif', key: '0' });
    drawButton(g, HINT, `${S.hint} −50`, { state: locked ? 'disabled' : 'normal', font: '700 14px system-ui, sans-serif', key: '1' });
    drawKeyboard(g, KEYS, { enter: S.enter }, () => null, pressed);
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    s = words ? build(words) : null;
    msg = '';
    msgT = 0;
    shake = 0;
    solvedT = -1;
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
    if (!s) {
      s = build(w);
      status();
    }
    render();
  });

  if (import.meta.env.DEV) {
    (window as unknown as { __ladderState?: () => LadderState | null }).__ladderState = () => s;
  }

  const tapAt = (x: number, y: number) => {
    if (hit(BACK, x, y)) return undo();
    if (hit(HINT, x, y)) return hint();
    const k = keyAt(KEYS, x, y);
    if (k) return press(k);
    // Tap an earlier rung to climb back down to it.
    const row = Math.floor((y - TOP) / RUNG);
    const r = rows()[row];
    if (r?.kind === 'rung' && !busy() && backTo(s!, r.i)) beep(ctx.settings.sound, 260, 50, 'triangle', 0.04);
  };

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
      else if (a.type === 'digit') {
        if (a.erase) press('BACK');
        else if (a.value === 0) undo();
        else if (a.value === 1) hint();
      } else if (a.type === 'pointer') {
        if (a.phase === 'down') pressed = keyAt(KEYS, a.x, a.y);
        const tap = tapper.handle(a);
        if (a.phase === 'up') {
          pressed = null;
          if (tap) tapAt(tap.down.x, tap.down.y);
        }
      }
    },
    dispose: () => loop.stop(),
  };
}
