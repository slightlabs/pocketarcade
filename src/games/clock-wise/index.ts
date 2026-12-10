import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { clear, palette, prepareContext, roundRectPath } from '../shared/canvas';
import { createRng } from '../shared/math';
import { beep, haptic } from '../shared/sound';
import { toDifficulty, type Difficulty } from '../shared/difficulty';
import { createTapper, drawButton, hit, nextFocus, text, wrapText, type Btn } from '../shared/ui';
import { pickStrings } from '../shared/i18n';
import { createTally, PROGRESS_WORDS, recentAverage, skillLine, skills } from '../shared/progress';
import { STRINGS } from './strings';
import { digital, dragTo, fromTotal, handAngles, makeMomentQuestion, makeQuestion, MOMENT_QUESTIONS, MOMENTS, momentStars, pointsFor, QUESTIONS, toTotal, type ClockQuestion, type DayQuestion, type Time } from './logic';
import { readJSON, writeJSON } from '../../storage/safeStorage';

const W = 400;
const H = 640;
const MONO = 'ui-monospace, Menlo, Consolas, monospace';
const AUTO_NEXT_S = 1.6;
const CX = W / 2;
const CY = 158;
const R = 100;

const OPTIONS: Btn[] = [0, 1, 2, 3].map((i) => ({ x: 30 + (i % 2) * 176, y: 384 + Math.floor(i / 2) * 88, w: 164, h: 76 }));
const NEXT: Btn = { x: 110, y: 570, w: 180, h: 50 };
const HOUR_DOWN: Btn = { x: 30, y: 384, w: 100, h: 56 };
const HOUR_UP: Btn = { x: 270, y: 384, w: 100, h: 56 };
const CHECK: Btn = { x: 140, y: 384, w: 120, h: 56 };
const KEY = 'clock-wise:day';
const ICONS = ['⏰', '🥣', '🚌', '🏫', '⚽', '🥪', '🌳', '🏊', '🍰', '🎬', '🍝', '🛏️'];
/** Sky colours through the day, one per moment. */
const SKY = ['#fbcfe8', '#bae6fd', '#93c5fd', '#7dd3fc', '#60a5fa', '#38bdf8', '#0ea5e9', '#22d3ee', '#fdba74', '#fb923c', '#7c3aed', '#1e1b4b'];
type Screen = 'menu' | 'classic' | 'map' | 'moment' | 'done';

function drawClock(g: CanvasRenderingContext2D, t: Time, ghost?: Time) {
  g.fillStyle = '#f1f5f9';
  g.beginPath();
  g.arc(CX, CY, R, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = palette.cyan;
  g.lineWidth = 5;
  g.stroke();
  // Minute ticks, longer every five.
  for (let k = 0; k < 60; k++) {
    const a = (k / 60) * Math.PI * 2;
    const r0 = k % 5 === 0 ? R - 13 : R - 7;
    g.strokeStyle = k % 5 === 0 ? '#334155' : '#94a3b8';
    g.lineWidth = k % 5 === 0 ? 2.5 : 1;
    g.beginPath();
    g.moveTo(CX + Math.sin(a) * r0, CY - Math.cos(a) * r0);
    g.lineTo(CX + Math.sin(a) * (R - 3), CY - Math.cos(a) * (R - 3));
    g.stroke();
  }
  for (let n = 1; n <= 12; n++) {
    const a = (n / 12) * Math.PI * 2;
    text(g, String(n), CX + Math.sin(a) * (R - 28), CY - Math.cos(a) * (R - 28) + 1, `700 18px ${MONO}`, '#0f172a');
  }
  const { hour, minute } = handAngles(t);
  const hand = (a: number, len: number, width: number, color: string) => {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(CX - Math.sin(a) * 10, CY + Math.cos(a) * 10);
    g.lineTo(CX + Math.sin(a) * len, CY - Math.cos(a) * len);
    g.stroke();
  };
  if (ghost) {
    // Where the hands should have been, faintly.
    const gh = handAngles(ghost);
    g.globalAlpha = 0.35;
    hand(gh.hour, R * 0.5, 8, '#16a34a');
    hand(gh.minute, R * 0.8, 4, '#16a34a');
    g.globalAlpha = 1;
  }
  hand(hour, R * 0.5, 8, '#0f172a'); // short, thick: hours
  hand(minute, R * 0.8, 4, '#0d9488'); // long, thin: minutes
  g.fillStyle = '#0f172a';
  g.beginPath();
  g.arc(CX, CY, 6, 0, Math.PI * 2);
  g.fill();
}

export default function createClockWise(ctx: GameContext): Game {
  const rng = createRng();
  let S = pickStrings(STRINGS, ctx.locale());
  let diff: Difficulty = 'normal';
  let n = 0;
  let q: ClockQuestion = makeQuestion(rng, diff, 0);
  let chosen = -1;
  let score = 0;
  let streak = 0;
  let right = 0;
  let auto = 0;
  let gained = 0;
  let focus = -1;
  let over = false;
  let tally = createTally();
  const tapper = createTapper();
  let screen: Screen = 'menu';
  let lastMode: 'classic' | 'moment' | null = null;
  let mi = 0;
  let dq: DayQuestion | null = null;
  let setTotal = 0;
  let dragging = false;
  let firstTry = 0;
  const stars: number[] = MOMENTS.map(() => 0);
  let restored = false;
  let hits: { x: number; y: number; w: number; h: number; on: () => void; off?: boolean }[] = [];
  let mfocus = 0;
  let showMFocus = false;
  let clock = 0;
  const totalStars = () => stars.reduce((a, b) => a + b, 0);
  const unlocked = () => {
    const i = stars.findIndex((v) => v === 0);
    return i < 0 ? MOMENTS.length - 1 : i;
  };
  const count = () => (screen === 'classic' ? QUESTIONS : MOMENT_QUESTIONS);
  const setting = () => screen === 'moment' && dq?.kind === 'set';

  const status = () => ctx.onStatus?.(screen === 'classic' ? S.question(Math.min(n + 1, QUESTIONS), QUESTIONS) : S.dayStatus(totalStars()));

  const finish = () => {
    over = true;
    loop.stop();
    render();
    ctx.onShareText?.(S.share(right, QUESTIONS));
    if (ctx.onProgress) {
      const earlier = ctx.history?.() ?? [];
      const PW = pickStrings(PROGRESS_WORDS, ctx.locale());
      tally.add('correct', right);
      const lines = [PW.compare(S.rightAnswers, right, recentAverage(earlier.map((r) => r.stats.correct ?? 0)))];
      const skill = skillLine(skills([...earlier.slice(-9), { stats: tally.stats }], 3), PW, (t) => S.topics[t] ?? t);
      if (skill) lines.push(skill);
      ctx.onProgress(tally.stats, lines);
    }
    ctx.onGameOver(score);
  };

  const next = () => {
    if (chosen < 0) return;
    n++;
    if (n >= count()) {
      if (screen === 'classic') return finish();
      stars[mi] = Math.max(stars[mi]!, momentStars(firstTry));
      writeJSON(KEY, { stars });
      screen = 'done';
      mfocus = 0;
      clock = 0;
      for (let k = 0; k < 4; k++) setTimeout(() => beep(ctx.settings.sound, 523 * 2 ** (k / 4), 140, 'triangle'), k * 110);
      status();
      return;
    }
    if (screen === 'classic') q = makeQuestion(rng, diff, n);
    else newMomentQuestion();
    chosen = -1;
    auto = 0;
    if (focus >= 0) focus = 0;
    status();
  };

  const choose = (i: number) => {
    if (chosen >= 0 || over) return;
    chosen = i;
    const ok = i === q.answer;
    if (screen === 'classic') tally.answer(q.topic, ok);
    if (ok) {
      gained = pointsFor(streak);
      score += gained;
      streak++;
      right++;
      firstTry++;
      auto = AUTO_NEXT_S;
      if (screen === 'classic') ctx.onScore(score);
      beep(ctx.settings.sound, 660 + Math.min(streak, 8) * 30, 80, 'triangle');
    } else {
      streak = 0;
      beep(ctx.settings.sound, 180, 160, 'square');
      haptic(ctx.settings.vibration, 30);
      if (focus >= 0) focus = 4;
    }
  };

  const newMomentQuestion = () => {
    dq = makeMomentQuestion(rng, mi, n);
    q = dq.q;
    // Set questions start from the given time (time later) or from 12 o'clock.
    setTotal = dq.q.add ? toTotal(dq.q.shown) : 0;
    dragging = false;
  };
  /** Check the time set on the clock: answer 0 means right, 1 wrong. */
  const check = () => {
    if (!dq || chosen >= 0) return;
    const ok = setTotal === toTotal(dq.target);
    q = { ...q, answer: 0 };
    choose(ok ? 0 : 1);
  };
  const nudge = (mins: number) => {
    if (chosen >= 0) return;
    setTotal = (((setTotal + mins) % 720) + 720) % 720;
    beep(ctx.settings.sound, 1200, 12, 'triangle', 0.015);
  };

  const update = (dt: number) => {
    clock += dt;
    if (auto > 0) {
      auto -= dt;
      if (auto <= 0) next();
    }
  };

  const renderQuiz = (g: CanvasRenderingContext2D) => {
    clear(g, W, H);
    if (screen === 'moment') {
      const bg = g.createLinearGradient(0, 0, 0, 300);
      bg.addColorStop(0, SKY[mi]!);
      bg.addColorStop(1, palette.bg);
      g.fillStyle = bg;
      g.fillRect(0, 0, W, 300);
      text(g, `${ICONS[mi]} ${S.scenes[MOMENTS[mi]!.scene]}`, 30, 26, '800 15px system-ui, sans-serif', mi >= 10 ? '#e2e8f0' : '#0f172a', 'left');
      text(g, `${Math.min(n + 1, MOMENT_QUESTIONS)}/${MOMENT_QUESTIONS}`, W - 30, 26, `700 14px ${MONO}`, mi >= 10 ? '#e2e8f0' : '#0f172a', 'right');
    } else {
      text(g, S.question(Math.min(n + 1, QUESTIONS), QUESTIONS), 30, 26, `600 14px ${MONO}`, palette.muted, 'left');
      if (streak >= 2) text(g, S.streak(streak), W - 30, 26, `600 14px ${MONO}`, palette.amber, 'right');
    }
    if (setting()) return renderSet(g);
    drawClock(g, q.shown);

    // Question, or the verdict and explanation once answered.
    const ans = q.options[q.answer]!;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    if (chosen < 0) {
      g.font = '700 19px system-ui, sans-serif';
      g.fillStyle = palette.text;
      wrapText(g, q.add ? S.elapsed(q.shown, q.add) : S.whatTime, W / 2, q.add ? 296 : 310, 330, 24);
    } else {
      const ok = chosen === q.answer;
      text(g, ok ? S.correct(gained) : S.notQuite, W / 2, 284, '800 20px system-ui, sans-serif', ok ? '#4ade80' : palette.red);
      g.font = '500 15px system-ui, sans-serif';
      g.fillStyle = palette.text;
      wrapText(g, q.add ? S.explainElapsed(q.shown, q.add) : S.explainRead(ans), W / 2, 312, 340, 20);
    }

    q.options.forEach((o, i) => {
      const state = chosen < 0 ? 'normal' : i === q.answer ? 'good' : i === chosen ? 'bad' : 'disabled';
      drawButton(g, OPTIONS[i]!, digital(o), { state, focus: focus === i, key: String(i + 1), font: `800 30px ${MONO}` });
    });
    if (chosen >= 0 && chosen !== q.answer) {
      drawButton(g, NEXT, n + 1 >= count() ? S.seeScore : S.next, { state: 'selected', focus: focus === 4 });
    } else if (chosen >= 0) {
      g.fillStyle = palette.cyan;
      roundRectPath(g, NEXT.x, NEXT.y + NEXT.h / 2 - 3, NEXT.w * (auto / AUTO_NEXT_S), 6, 3);
      g.fill();
    }
  };

  const renderSet = (g: CanvasRenderingContext2D) => {
    const d = dq!;
    const now = fromTotal(setTotal);
    drawClock(g, now, chosen === 1 ? d.target : undefined);
    if (dragging || chosen < 0) {
      // A grab dot on the tip of the long hand.
      const a = handAngles(now).minute;
      g.fillStyle = dragging ? '#f59e0b' : 'rgba(13,148,136,0.85)';
      g.beginPath();
      g.arc(CX + Math.sin(a) * R * 0.8, CY - Math.cos(a) * R * 0.8, dragging ? 11 : 9, 0, Math.PI * 2);
      g.fill();
    }
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    if (chosen < 0) {
      g.font = '700 18px system-ui, sans-serif';
      g.fillStyle = palette.text;
      const ask = d.q.add ? S.setLater(d.q.shown, d.q.add) : S.setTo(S.words(d.target), mi < 4 ? digital(d.target) : null);
      wrapText(g, ask, W / 2, 292, 340, 23);
      text(g, S.dragHint, W / 2, 350, '500 13px system-ui, sans-serif', palette.muted);
      drawButton(g, HOUR_DOWN, S.hourDown, { focus: focus === 0, font: '700 16px system-ui, sans-serif' });
      drawButton(g, CHECK, S.check, { state: 'selected', focus: focus === 1, font: '800 18px system-ui, sans-serif' });
      drawButton(g, HOUR_UP, S.hourUp, { focus: focus === 2, font: '700 16px system-ui, sans-serif' });
      // Early on, a digital readout helps match the hands to the time.
      if (mi < 4) text(g, digital(now), W / 2, 476, `800 34px ${MONO}`, '#94a3b8');
    } else {
      const ok = chosen === 0;
      text(g, ok ? S.correct(gained) : S.notQuite, W / 2, 284, '800 20px system-ui, sans-serif', ok ? '#4ade80' : palette.red);
      g.font = '500 15px system-ui, sans-serif';
      g.fillStyle = palette.text;
      const y = wrapText(g, d.q.add ? S.explainElapsed(d.q.shown, d.q.add) : S.explainRead(d.target), W / 2, 314, 340, 20);
      if (!ok) wrapText(g, S.youSet(digital(now)), W / 2, y + 10, 340, 20);
      if (!ok) drawButton(g, NEXT, n + 1 >= count() ? S.seeScore : S.next, { state: 'selected', focus: focus === 4 });
      else {
        g.fillStyle = palette.cyan;
        roundRectPath(g, NEXT.x, NEXT.y + NEXT.h / 2 - 3, NEXT.w * (auto / AUTO_NEXT_S), 6, 3);
        g.fill();
      }
    }
  };

  const button = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, label: string, col: string, on: () => void) => {
    g.fillStyle = col;
    roundRectPath(g, x, y, w, h, 14);
    g.fill();
    if (showMFocus && hits.length === mfocus) {
      g.strokeStyle = palette.amber;
      g.lineWidth = 3;
      g.stroke();
    }
    text(g, label, x + w / 2, y + h / 2 + 1, '800 18px system-ui, sans-serif', '#fff');
    hits.push({ x, y, w, h, on });
  };
  const renderMenu = (g: CanvasRenderingContext2D) => {
    clear(g, W, H);
    const t = ctx.settings.reducedMotion ? { h: 10, m: 10 } : fromTotal(Math.floor(clock * 20) % 720);
    drawClock(g, t);
    text(g, S.title, W / 2, 300, '900 34px Georgia, serif', '#fef3c7');
    button(g, 60, 340, W - 120, 60, S.dayBtn(totalStars(), MOMENTS.length * 3), '#ea580c', openMap);
    text(g, S.dayHint, W / 2, 418, '600 13px system-ui, sans-serif', '#fed7aa');
    button(g, 60, 450, W - 120, 56, S.classic, '#2563eb', startClassic);
    text(g, S.classicHint, W / 2, 524, '600 13px system-ui, sans-serif', '#bfdbfe');
  };
  const renderMap = (g: CanvasRenderingContext2D) => {
    clear(g, W, H);
    text(g, S.dayTitle, W / 2, 32, '900 26px Georgia, serif', '#fef3c7');
    text(g, `★ ${totalStars()} / ${MOMENTS.length * 3}`, W / 2, 60, '800 14px system-ui, sans-serif', '#fde047');
    const top = unlocked();
    for (let i = 0; i < MOMENTS.length; i++) {
      const x = 22 + (i % 3) * 122;
      const y = 80 + Math.floor(i / 3) * 128;
      const can = i <= top;
      g.fillStyle = can ? SKY[i]! : 'rgba(255,255,255,0.06)';
      roundRectPath(g, x, y, 110, 116, 14);
      g.fill();
      if (showMFocus && hits.length === mfocus) {
        g.strokeStyle = palette.amber;
        g.lineWidth = 3;
        g.stroke();
      }
      if (can) {
        const ink = i >= 10 ? '#f1f5f9' : '#0f172a';
        text(g, ICONS[i]!, x + 55, y + 34, '30px system-ui, sans-serif', ink);
        text(g, S.scenes[MOMENTS[i]!.scene], x + 55, y + 66, '800 13px system-ui, sans-serif', ink);
        text(g, MOMENTS[i]!.kinds.map((k) => S.kinds[k]).join(' + '), x + 55, y + 83, '600 10px system-ui, sans-serif', ink);
        for (let k = 0; k < 3; k++) text(g, '★', x + 37 + k * 18, y + 102, '900 15px system-ui, sans-serif', k < stars[i]! ? '#f59e0b' : 'rgba(51,65,85,0.3)');
      } else text(g, '🔒', x + 55, y + 58, '20px system-ui, sans-serif', '#fff');
      hits.push({ x, y, w: 110, h: 116, off: !can, on: () => startMoment(i) });
    }
    button(g, 140, H - 44, W - 280, 34, S.back, '#334155', () => {
      screen = 'menu';
      mfocus = 0;
    });
  };
  const renderDone = (g: CanvasRenderingContext2D) => {
    clear(g, W, H);
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, SKY[mi]!);
    bg.addColorStop(1, palette.bg);
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    text(g, ICONS[mi]!, W / 2, 110, '56px system-ui, sans-serif', '#fff');
    text(g, S.momentDone, W / 2, 180, '900 28px Georgia, serif', '#fef3c7');
    const st = momentStars(firstTry);
    for (let k = 0; k < 3; k++) {
      const pop = ctx.settings.reducedMotion ? 1 : Math.min(1, Math.max(0, clock * 3 - k));
      text(g, '★', W / 2 + (k - 1) * 54, 236, `900 ${Math.round(44 * (0.5 + pop / 2))}px system-ui, sans-serif`, k < st ? '#fde047' : 'rgba(255,255,255,0.2)');
    }
    text(g, S.firstTry(firstTry, MOMENT_QUESTIONS), W / 2, 284, '700 15px system-ui, sans-serif', '#e2e8f0');
    if (mi + 1 < MOMENTS.length) button(g, 80, 320, W - 160, 52, S.nextMoment, '#16a34a', () => startMoment(mi + 1));
    else button(g, 80, 320, W - 160, 52, S.again, '#16a34a', () => startMoment(mi));
    button(g, 80, 386, W - 160, 44, S.map, '#334155', openMap);
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    hits = [];
    if (screen === 'menu') renderMenu(g);
    else if (screen === 'map') renderMap(g);
    else if (screen === 'done') renderDone(g);
    else renderQuiz(g);
  };

  const loop = createLoop(update, render);

  const begin = () => {
    n = 0;
    chosen = -1;
    score = 0;
    streak = 0;
    right = 0;
    firstTry = 0;
    auto = 0;
    focus = -1;
    over = false;
    ctx.onScore(0);
  };
  const startClassic = () => {
    lastMode = 'classic';
    screen = 'classic';
    diff = toDifficulty(ctx.variant());
    begin();
    tally = createTally();
    dq = null;
    q = makeQuestion(rng, diff, 0);
    status();
  };
  const startMoment = (i: number) => {
    lastMode = 'moment';
    screen = 'moment';
    mi = i;
    begin();
    newMomentQuestion();
    status();
  };
  const openMap = () => {
    lastMode = 'moment';
    screen = 'map';
    mfocus = unlocked();
    status();
  };

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    tapper.cancel();
    showMFocus = false;
    if (!restored) {
      restored = true;
      const saved = readJSON<{ stars?: number[] } | null>(KEY, null);
      if (saved && Array.isArray(saved.stars)) saved.stars.forEach((v, i) => i < MOMENTS.length && (stars[i] = Math.max(0, Math.min(3, v | 0))));
    }
    // Play again goes straight back to the mode you were playing.
    if (lastMode === 'classic') startClassic();
    else if (lastMode === 'moment') openMap();
    else {
      screen = 'menu';
      mfocus = 0;
      over = false;
      ctx.onScore(0);
      status();
    }
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    Object.assign(window, { __clock: () => ({ q, dq, n, chosen, score, stars, startMoment, startClassic, setTotal }) });
  }

  const buttons = (): (Btn | null)[] => [...OPTIONS, chosen >= 0 && chosen !== q.answer ? NEXT : null];

  return {
    start: () => loop.start(),
    pause: () => {
      tapper.cancel();
      loop.stop();
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (over) return;
      if (screen === 'menu' || screen === 'map' || screen === 'done') {
        if (a.type === 'pointer') {
          const tap = tapper.handle(a);
          if (!tap) return;
          showMFocus = false;
          for (let i = hits.length - 1; i >= 0; i--) {
            const h = hits[i]!;
            if (tap.x >= h.x && tap.x <= h.x + h.w && tap.y >= h.y && tap.y <= h.y + h.h) {
              if (!h.off) h.on();
              return;
            }
          }
        } else if (a.type === 'direction' && a.pressed) {
          showMFocus = true;
          const k = Math.max(1, hits.length);
          mfocus = (mfocus + (a.dir === 'up' || a.dir === 'left' ? k - 1 : 1)) % k;
        } else if (a.type === 'primary') {
          showMFocus = true;
          const h = hits[Math.min(Math.max(0, mfocus), hits.length - 1)];
          if (h && !h.off) h.on();
        }
        return;
      }
      if (setting() && chosen < 0) {
        const snap = dq!.snap;
        if (a.type === 'pointer') {
          const onFace = Math.hypot(a.x - CX, a.y - CY) < R + 24;
          if (a.phase === 'down' && onFace) {
            dragging = true;
            focus = -1;
          }
          if (dragging && (a.phase === 'down' || a.phase === 'move')) {
            const before = setTotal;
            setTotal = dragTo(setTotal, Math.atan2(a.x - CX, CY - a.y), snap);
            if (setTotal !== before) beep(ctx.settings.sound, 1400, 8, 'triangle', 0.012);
            return;
          }
          if (a.phase === 'up' && dragging) {
            dragging = false;
            return;
          }
          const tap = tapper.handle(a);
          if (!tap) return;
          if (hit(HOUR_DOWN, tap.x, tap.y)) nudge(-60);
          else if (hit(HOUR_UP, tap.x, tap.y)) nudge(60);
          else if (hit(CHECK, tap.x, tap.y)) check();
        } else if (a.type === 'direction' && a.pressed) {
          if (a.dir === 'left') nudge(-snap);
          else if (a.dir === 'right') nudge(snap);
          else if (a.dir === 'up') nudge(60);
          else nudge(-60);
        } else if (a.type === 'primary') check();
        return;
      }
      if (a.type === 'pointer') {
        const tap = tapper.handle(a);
        if (!tap) return;
        focus = -1;
        if (chosen >= 0) {
          if (hit(NEXT, tap.x, tap.y) || chosen === q.answer) next();
          return;
        }
        const i = OPTIONS.findIndex((b) => hit(b, tap.x, tap.y));
        if (i >= 0) choose(i);
      } else if (a.type === 'digit') {
        if (chosen < 0 && a.value >= 1 && a.value <= 4) choose(a.value - 1);
      } else if (a.type === 'direction' && a.pressed) {
        const btns = buttons();
        focus = focus < 0 ? (chosen >= 0 && btns[4] ? 4 : 0) : nextFocus(btns, focus, a.dir);
      } else if (a.type === 'primary') {
        if (chosen >= 0) next();
        else if (focus >= 0 && focus < 4) choose(focus);
        else focus = 0;
      }
    },
    dispose: () => loop.stop(),
  };
}
