import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { palette, prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { createRng } from '../shared/math';
import { drawShape, SHAPES } from '../shared/shapes';
import { drawButton, hit, type Btn } from '../shared/ui';
import type { Difficulty } from '../shared/difficulty';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { ROUNDS, STAGES, TRAIL_ROUNDS, makeRound, makeTrailRound, roundPoints, stageStars, type Round } from './logic';
import { STRINGS } from './strings';

export const W = 360;
export const H = 580;
const SX = 12;
const SY = 84;
const SW = 336;
const SH = 316;
const BTN_Y = SY + SH + 24;
const BTN_W = 96;
const FLASH = 2.4;
const KEY = 'count-up:trail';
const btnAt = (k: number): Btn => ({ x: W / 2 - (BTN_W * 3 + 16 * 2) / 2 + k * (BTN_W + 16), y: BTN_Y, w: BTN_W, h: 76 });
/** Scene colours by stage: meadow, pond, sky, sand. */
const SCENES = ['#ecfccb', '#cffafe', '#e0e7ff', '#fef3c7'];

type Screen = 'menu' | 'quick' | 'map' | 'trail' | 'cleared';

export default function createCountUp(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const rng = createRng();
  let level: Difficulty = 'normal';
  let round: Round = makeRound(level, rng);
  let index = 0;
  let tries = 0;
  /** Wrong choices this round (greyed out). */
  let wrongs = new Set<number>();
  let reveal = false;
  let revealT = 0;
  let shakeT = 0;
  let enterT = 0;
  let roundT = 0;
  let score = 0;
  let firstTry = 0;
  let focus = 1;
  let showFocus = false;
  let over = false;
  let screen: Screen = 'menu';
  let lastMode: 'quick' | 'trail' | null = null;
  let stage = 0;
  const stars: number[] = STAGES.map(() => 0);
  let restored = false;
  let hits: { x: number; y: number; w: number; h: number; on: () => void; off?: boolean }[] = [];
  let time = 0;
  const rounds = () => (screen === 'quick' ? ROUNDS : TRAIL_ROUNDS);
  const totalStars = () => stars.reduce((a, b) => a + b, 0);
  const unlocked = () => {
    const i = stars.findIndex((v) => v === 0);
    return i < 0 ? STAGES.length - 1 : i;
  };

  const status = () => ctx.onStatus?.(screen === 'quick' ? S.status(level) : S.trailStatus(totalStars()));

  const newRound = () => {
    round = screen === 'quick' ? makeRound(level, rng, round.count) : makeTrailRound(stage, rng, index);
    tries = 0;
    wrongs = new Set();
    reveal = false;
    enterT = 0;
    roundT = 0;
  };

  const next = () => {
    index++;
    if (index >= rounds()) {
      if (screen === 'trail') {
        stars[stage] = Math.max(stars[stage]!, stageStars(firstTry));
        writeJSON(KEY, { stars });
        status();
        screen = 'cleared';
        focus = 0;
        for (let k = 0; k < 4; k++) setTimeout(() => beep(ctx.settings.sound, 523 * 2 ** (k / 4), 140, 'triangle', 0.045), k * 110);
        return;
      }
      over = true;
      loop.stop();
      render();
      ctx.onShareText?.(S.share(firstTry, ROUNDS));
      ctx.onGameOver(score);
      return;
    }
    newRound();
  };

  const answer = (k: number) => {
    if (over || reveal || wrongs.has(k)) return;
    const v = round.choices[k]!;
    tries++;
    if (v === round.answer) {
      if (tries === 1) firstTry++;
      if (screen === 'quick') {
        score += roundPoints(level, tries);
        ctx.onScore(score);
      }
      reveal = true;
      revealT = 0;
      beep(ctx.settings.sound, 660, 80, 'triangle', 0.045);
      setTimeout(() => beep(ctx.settings.sound, 880, 120, 'triangle', 0.045), 100);
      haptic(ctx.settings.vibration, 20);
    } else {
      wrongs.add(k);
      shakeT = 0.4;
      beep(ctx.settings.sound, 220, 120, 'sine', 0.035);
      if (tries >= 2) {
        reveal = true;
        revealT = 0;
      }
    }
  };

  /** What the reveal counts out, in order: each thing's label, or 0 for things it skips. */
  const labels = (): number[] => {
    const r = round;
    if (r.kind === 'add') return r.things.map((_, k) => k + 1);
    if (r.kind === 'more') {
      // Pair them off: the left group's extras are the answer.
      let n = 0;
      const right = r.things.filter((t) => t.shape === r.shape2).length;
      return r.things.map((t) => (t.shape === r.shape ? (++n > right ? n - right : 0) : 0));
    }
    if (r.kind === 'ten') return r.things.map(() => 0);
    let n = 0;
    return r.things.map((t) => (t.shape === r.shape ? ++n : 0));
  };
  const revealCount = () => (round.kind === 'ten' ? round.answer : Math.max(1, labels().filter(Boolean).length));

  const update = (dt: number) => {
    time += dt;
    if (screen !== 'quick' && screen !== 'trail') return;
    if (enterT < 1) enterT = Math.min(1, enterT + dt * (ctx.settings.reducedMotion ? 99 : 3));
    roundT += dt;
    if (shakeT > 0) shakeT = Math.max(0, shakeT - dt);
    if (reveal) {
      revealT += dt;
      // Count things one by one, then move on.
      const n = revealCount();
      const pace = Math.max(0.12, 0.9 / n);
      if (revealT > n * pace + 0.9) next();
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
    if (showFocus && hits.length === focus) {
      g.strokeStyle = palette.amber;
      g.lineWidth = 3;
      g.stroke();
    }
    text(g, label, x + w / 2, y + h / 2 + 1, '800 18px system-ui, sans-serif', '#fff', 'center', w - 10);
    g.globalAlpha = 1;
    hits.push({ x, y, w, h, on, off });
  };

  /** The question line: words with little shape icons in it. */
  const question = (g: CanvasRenderingContext2D) => {
    const r = round;
    const icon = (sh: Round['shape'], col: string) => ({ sh, col });
    const parts: (string | { sh: Round['shape']; col: string })[] =
      r.kind === 'add'
        ? [S.altogether]
        : r.kind === 'more'
          ? [S.moreA, icon(r.shape, r.colour), S.moreB, icon(r.shape2!, r.colour2!), '?']
          : r.kind === 'ten'
            ? [S.makeTen]
            : [S.howMany, icon(r.shape, level === 'hard' && screen === 'quick' ? '#e2e8f0' : r.colour), '?'];
    g.font = '800 22px system-ui, sans-serif';
    const iconS = 30;
    const widths = parts.map((p) => (typeof p === 'string' ? g.measureText(p).width : iconS));
    const total = widths.reduce((a, b) => a + b, 0) + (parts.length - 1) * 6;
    let x = W / 2 - total / 2;
    parts.forEach((p, k) => {
      if (typeof p === 'string') text(g, p, x, 56, '800 22px system-ui, sans-serif', palette.text, 'left');
      else drawShape(g, p.sh, x + iconS / 2, 56, iconS, p.col);
      x += widths[k]! + 6;
    });
  };

  const renderRound = (g: CanvasRenderingContext2D) => {
    g.fillStyle = palette.bg;
    g.fillRect(0, 0, W, H);
    const n = rounds();
    text(g, screen === 'quick' ? S.round(Math.min(index + 1, n), n) : S.stage(stage + 1), 14, 20, '700 14px system-ui, sans-serif', palette.muted, 'left');
    for (let k = 0; k < n; k++) {
      g.fillStyle = k < index ? '#34d399' : k === index ? palette.amber : 'rgba(148,163,184,0.35)';
      g.beginPath();
      g.arc(W - 14 - (n - 1 - k) * 14, 20, 4.5, 0, Math.PI * 2);
      g.fill();
    }
    question(g);

    const shake = shakeT > 0 ? Math.sin(shakeT * 60) * 5 * (shakeT / 0.4) : 0;
    g.save();
    g.translate(shake, 0);
    g.fillStyle = SCENES[screen === 'quick' ? 0 : Math.floor(stage / 3) % SCENES.length]!;
    g.beginPath();
    g.roundRect(SX, SY, SW, SH, 16);
    g.fill();
    const [cols, rows] = round.grid;
    const size = Math.min(SW / cols, SH / rows) * 0.72;
    if (round.kind === 'add' || round.kind === 'more') {
      g.strokeStyle = 'rgba(15,23,42,0.18)';
      g.setLineDash([8, 8]);
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(SX + SW / 2, SY + 14);
      g.lineTo(SX + SW / 2, SY + SH - 14);
      g.stroke();
      g.setLineDash([]);
    }
    if (round.kind === 'ten') {
      // The ten-frame: two rows of five boxes.
      for (let k = 0; k < 10; k++) {
        const cx = SX + (0.14 + (k % 5) * 0.18) * SW;
        const cy = SY + (k < 5 ? 0.33 : 0.67) * SH;
        g.strokeStyle = 'rgba(15,23,42,0.35)';
        g.lineWidth = 3;
        g.strokeRect(cx - 28, cy - 28, 56, 56);
        // The reveal counts the empty boxes.
        const empty = k - round.count;
        if (reveal && empty >= 0) {
          const pace = Math.max(0.12, 0.9 / round.answer);
          if (revealT > empty * pace) text(g, String(empty + 1), cx, cy + 1, '900 24px system-ui, sans-serif', '#16a34a');
        }
      }
    }
    const lab = labels();
    const pace = Math.max(0.12, 0.9 / revealCount());
    const hidden = round.kind === 'flash' && !reveal && roundT > FLASH;
    round.things.forEach((t, k) => {
      const tx = SX + t.x * SW;
      const ty = SY + t.y * SH;
      const pop = Math.min(1, enterT * 1.4 - (k / round.things.length) * 0.4);
      if (pop <= 0) return;
      const sCur = (round.kind === 'ten' ? 44 : size) * (0.6 + 0.4 * Math.max(0, pop));
      const counted = lab[k]!;
      const dim = reveal && !counted && round.kind !== 'ten' && round.kind !== 'add';
      g.globalAlpha = dim ? 0.25 : 1;
      drawShape(g, t.shape, tx, ty, sCur, t.colour);
      g.globalAlpha = 1;
      if (reveal && counted && revealT > (counted - 1) * pace) {
        g.fillStyle = 'rgba(15,23,42,0.75)';
        g.beginPath();
        g.arc(tx + sCur * 0.42, ty - sCur * 0.42, 11, 0, Math.PI * 2);
        g.fill();
        text(g, String(counted), tx + sCur * 0.42, ty - sCur * 0.42 + 1, '800 13px system-ui, sans-serif', '#fff');
      }
    });
    if (round.kind === 'flash' && !reveal) {
      // A countdown bar, then a curtain.
      if (hidden) {
        g.fillStyle = '#334155';
        g.beginPath();
        g.roundRect(SX, SY, SW, SH, 16);
        g.fill();
        text(g, S.remember, SX + SW / 2, SY + SH / 2, '800 22px system-ui, sans-serif', '#e2e8f0');
      } else {
        g.fillStyle = 'rgba(15,23,42,0.2)';
        g.fillRect(SX + 16, SY + SH - 14, SW - 32, 6);
        g.fillStyle = palette.amber;
        g.fillRect(SX + 16, SY + SH - 14, (SW - 32) * (1 - roundT / FLASH), 6);
      }
    }
    g.restore();

    round.choices.forEach((v, k) => {
      const right = reveal && v === round.answer;
      drawButton(g, btnAt(k), String(v), {
        state: wrongs.has(k) ? 'bad' : right ? 'good' : 'normal',
        focus: showFocus && focus === k,
        font: '800 36px system-ui, sans-serif',
      });
    });
  };

  const renderMenu = (g: CanvasRenderingContext2D) => {
    g.fillStyle = palette.bg;
    g.fillRect(0, 0, W, H);
    for (let k = 0; k < 5; k++) {
      const bob = ctx.settings.reducedMotion ? 0 : Math.sin(time * 2 + k) * 5;
      drawShape(g, SHAPES[k]!, 60 + k * 60, 110 + bob, 44);
      text(g, String(k + 1), 60 + k * 60, 160, '900 20px system-ui, sans-serif', '#fef3c7');
    }
    text(g, S.title, W / 2, 220, '900 34px Georgia, serif', '#fef3c7');
    button(g, 50, 260, W - 100, 58, S.trail(totalStars(), STAGES.length * 3), '#7c3aed', openMap);
    text(g, S.trailHint, W / 2, 334, '600 12px system-ui, sans-serif', '#ddd6fe', 'center', W - 30);
    button(g, 50, 362, W - 100, 54, S.quick, '#2563eb', startQuick);
    text(g, S.quickHint, W / 2, 432, '600 12px system-ui, sans-serif', '#bfdbfe', 'center', W - 30);
  };

  const renderMap = (g: CanvasRenderingContext2D) => {
    g.fillStyle = palette.bg;
    g.fillRect(0, 0, W, H);
    text(g, S.trailTitle, W / 2, 32, '900 24px Georgia, serif', '#fef3c7');
    text(g, `★ ${totalStars()} / ${STAGES.length * 3}`, W / 2, 60, '800 14px system-ui, sans-serif', '#fde047');
    const top = unlocked();
    for (let i = 0; i < STAGES.length; i++) {
      const x = 22 + (i % 3) * 110;
      const y = 82 + Math.floor(i / 3) * 104;
      const can = i <= top;
      g.fillStyle = can ? SCENES[Math.floor(i / 3) % SCENES.length]! : 'rgba(255,255,255,0.08)';
      roundRectPath(g, x, y, 96, 92, 14);
      g.fill();
      if (showFocus && hits.length === focus) {
        g.strokeStyle = palette.amber;
        g.lineWidth = 3;
        g.stroke();
      }
      if (can) {
        text(g, String(i + 1), x + 14, y + 16, '900 14px system-ui, sans-serif', '#334155');
        text(g, S.kinds[STAGES[i]!.kinds.length > 2 ? 'mix' : STAGES[i]!.kinds[0]!], x + 48, y + 44, '800 13px system-ui, sans-serif', '#1e293b', 'center', 88);
        for (let k = 0; k < 3; k++) text(g, '★', x + 30 + k * 18, y + 74, '900 15px system-ui, sans-serif', k < stars[i]! ? '#f59e0b' : 'rgba(51,65,85,0.2)');
      } else text(g, '🔒', x + 48, y + 46, '20px system-ui, sans-serif', '#fff');
      hits.push({ x, y, w: 96, h: 92, off: !can, on: () => startStage(i) });
    }
    button(g, 120, H - 46, W - 240, 36, S.back, '#334155', () => {
      screen = 'menu';
      focus = 0;
    });
  };

  const renderCleared = (g: CanvasRenderingContext2D) => {
    g.fillStyle = palette.bg;
    g.fillRect(0, 0, W, H);
    const n = stageStars(firstTry);
    text(g, S.cleared, W / 2, 170, '900 30px Georgia, serif', '#fef3c7');
    for (let k = 0; k < 3; k++) {
      const pop = ctx.settings.reducedMotion ? 1 : Math.min(1, Math.max(0, time * 3 - k));
      text(g, '★', W / 2 + (k - 1) * 54, 230, `900 ${Math.round(46 * (0.5 + pop / 2))}px system-ui, sans-serif`, k < n ? '#fde047' : 'rgba(255,255,255,0.2)');
    }
    text(g, S.firstTry(firstTry, TRAIL_ROUNDS), W / 2, 280, '700 15px system-ui, sans-serif', '#e2e8f0');
    if (stage + 1 < STAGES.length) button(g, 60, 310, W - 120, 52, S.next, '#16a34a', () => startStage(stage + 1));
    else button(g, 60, 310, W - 120, 52, S.again, '#16a34a', () => startStage(stage));
    button(g, 60, 374, W - 120, 44, S.map, '#334155', openMap);
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    hits = [];
    if (screen === 'menu') renderMenu(g);
    else if (screen === 'map') renderMap(g);
    else if (screen === 'cleared') renderCleared(g);
    else renderRound(g);
    g.textBaseline = 'alphabetic';
  };

  const loop = createLoop(update, render);

  const begin = () => {
    index = 0;
    score = 0;
    firstTry = 0;
    revealT = 0;
    shakeT = 0;
    focus = 1;
    over = false;
    ctx.onScore(0);
    newRound();
    status();
  };
  const startQuick = () => {
    lastMode = 'quick';
    screen = 'quick';
    const v = ctx.variant();
    level = v === 'easy' || v === 'hard' ? v : 'normal';
    begin();
  };
  const startStage = (i: number) => {
    lastMode = 'trail';
    stage = i;
    screen = 'trail';
    begin();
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
      if (saved && Array.isArray(saved.stars)) saved.stars.forEach((v, i) => i < STAGES.length && (stars[i] = Math.max(0, Math.min(3, v | 0))));
    }
    showFocus = false;
    // Play again goes straight back to the mode you were playing.
    if (lastMode === 'quick') startQuick();
    else if (lastMode === 'trail') openMap();
    else {
      screen = 'menu';
      focus = 0;
      over = false;
      ctx.onScore(0);
      status();
    }
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    Object.assign(window, { __count: () => ({ round, index, reveal, stars, startStage, startQuick }) });
  }

  const playing = () => screen === 'quick' || screen === 'trail';

  return {
    start: () => loop.start(),
    pause: () => loop.stop(),
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (over || !loop.running) return;
      if (a.type === 'pointer') {
        if (a.phase !== 'down') return;
        showFocus = false;
        if (playing()) {
          for (let k = 0; k < 3; k++) if (hit(btnAt(k), a.x, a.y)) return answer(k);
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
      if (playing()) {
        if (a.type === 'direction' && a.pressed) {
          showFocus = true;
          if (a.dir === 'left') focus = (focus + 2) % 3;
          else if (a.dir === 'right') focus = (focus + 1) % 3;
        } else if (a.type === 'primary') {
          if (!showFocus) showFocus = true;
          else answer(focus);
        } else if (a.type === 'digit') {
          // Typing the number works too (single digits; 0 can't be an answer).
          const k = round.choices.indexOf(a.value);
          if (k >= 0) answer(k);
        }
        return;
      }
      if (a.type === 'direction' && a.pressed) {
        showFocus = true;
        const n = Math.max(1, hits.length);
        focus = (focus + (a.dir === 'up' || a.dir === 'left' ? n - 1 : 1)) % n;
      } else if (a.type === 'primary') {
        showFocus = true;
        const h = hits[Math.min(Math.max(0, focus), hits.length - 1)];
        if (h && !h.off) h.on();
      }
    },
    dispose: () => loop.stop(),
  };
}
