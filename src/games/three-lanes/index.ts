import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { palette, prepareContext, roundRectPath } from '../shared/canvas';
import { createRng } from '../shared/math';
import { beep, haptic } from '../shared/sound';
import { toDifficulty } from '../shared/difficulty';
import { CARDS, cpuChoice, createLanes, HANDS, LANE_CAP, matchScore, nextHand, playRound, scoreLanes, total, type LanesState } from './logic';

export const W = 360;
export const H = 640;
const PAD = 12;
const GAP = 8;
const LANE_W = (W - PAD * 2 - GAP * 2) / 3;
const LANE = { y: 50, h: 440 };
const MID = LANE.y + LANE.h / 2;
const CARD = { w: 44, h: 34, step: 38 };
const HAND = { y: 530, w: 36, h: 52 };
const HAND_X = (W - HAND.w * 9 - 4 * 8) / 2;

const YOU = { fill: '#0f766e', ring: '#2dd4bf' };
const CPU = { fill: '#7c2d12', ring: '#fb923c' };
const laneX = (i: number) => PAD + i * (LANE_W + GAP);

export default function createThreeLanes(ctx: GameContext): Game {
  const rng = createRng();
  let s: LanesState = createLanes(rng, toDifficulty(ctx.variant()));
  let pick: number | null = null;
  let laneCursor = 1;
  let keyboard = false;
  let reveal = -1; // seconds since the last reveal
  let endT = -1;

  const status = () => ctx.onStatus?.(`Hand ${s.handNo}/${HANDS} · Hands won ${s.you.hands}–${s.cpu.hands}`);

  const update = (dt: number) => {
    if (reveal >= 0) {
      const before = reveal;
      reveal += dt;
      if (before < 0.35 && reveal >= 0.35) beep(ctx.settings.sound, 330, 60, 'triangle');
      if (reveal > 0.8) reveal = -1;
    }
    if (endT >= 0) {
      endT += dt;
      if (endT > 1.8) {
        endT = -1;
        loop.stop();
        render();
        ctx.onGameOver(matchScore(s));
      }
    }
  };

  const card = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, n: number | null, side: typeof YOU, alpha = 1) => {
    g.globalAlpha = alpha;
    g.fillStyle = n === null ? '#1e293b' : side.fill;
    roundRectPath(g, x, y, w, h, 7);
    g.fill();
    g.strokeStyle = side.ring;
    g.lineWidth = 2;
    roundRectPath(g, x, y, w, h, 7);
    g.stroke();
    g.fillStyle = '#f8fafc';
    g.textAlign = 'center';
    g.font = `800 ${Math.round(h * 0.55)}px system-ui, sans-serif`;
    g.fillText(n === null ? '?' : String(n), x + w / 2, y + h * 0.7);
    g.globalAlpha = 1;
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    g.fillStyle = palette.bg;
    g.fillRect(0, 0, W, H);
    const h = s.hand;
    g.textBaseline = 'alphabetic';

    g.font = '800 17px system-ui, sans-serif';
    g.textAlign = 'left';
    g.fillStyle = palette.text;
    g.fillText(`Hand ${s.handNo}/${HANDS}`, PAD, 30);
    g.textAlign = 'right';
    g.font = '700 14px system-ui, sans-serif';
    g.fillStyle = YOU.ring;
    const lead = scoreLanes(h.lanes);
    g.fillText(`You ${lead.you}`, W - PAD - 70, 30);
    g.fillStyle = CPU.ring;
    g.fillText(`CPU ${lead.cpu}`, W - PAD, 30);

    const animating = reveal >= 0 && s.last;
    h.lanes.forEach((l, i) => {
      const x = laneX(i);
      const a = total(l.you);
      const b = total(l.cpu);
      const youLead = a !== b && a > b !== l.low;
      const cpuLead = a !== b && !youLead;
      g.fillStyle = l.low ? '#1a1838' : '#111d3d';
      roundRectPath(g, x, LANE.y, LANE_W, LANE.h, 12);
      g.fill();
      g.strokeStyle = youLead ? YOU.ring : cpuLead ? CPU.ring : 'rgba(255,255,255,0.08)';
      g.lineWidth = youLead || cpuLead ? 2.5 : 1;
      const target = pick !== null && l.you.length < LANE_CAP && !s.handOver;
      if (target) {
        g.strokeStyle = palette.amber;
        g.lineWidth = keyboard && laneCursor === i ? 4 : 2.5;
      }
      roundRectPath(g, x, LANE.y, LANE_W, LANE.h, 12);
      g.stroke();

      // Lane value.
      g.textAlign = 'center';
      g.fillStyle = palette.amber;
      g.font = '800 20px system-ui, sans-serif';
      g.fillText(`${l.value} ${l.value === 1 ? 'pt' : 'pts'}`, x + LANE_W / 2, MID + 7);
      if (l.low) {
        g.font = '800 11px system-ui, sans-serif';
        g.fillStyle = '#c4b5fd';
        g.fillText('☾ LOW WINS', x + LANE_W / 2, MID + 24);
      }
      g.font = '700 13px system-ui, sans-serif';
      g.fillStyle = CPU.ring;
      g.fillText(`CPU ${b}`, x + LANE_W / 2, MID - 18);
      g.fillStyle = YOU.ring;
      g.fillText(`You ${a}`, x + LANE_W / 2, MID + (l.low ? 44 : 34));
      g.strokeStyle = 'rgba(255,255,255,0.1)';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(x + 8, MID - 8);
      g.lineTo(x + LANE_W - 8, MID - 8);
      g.stroke();

      const cx = x + (LANE_W - CARD.w) / 2;
      l.cpu.forEach((n, k) => {
        const isNew = animating && s.last!.cpu.lane === i && k === l.cpu.length - 1;
        const y = LANE.y + 10 + k * CARD.step;
        if (isNew) {
          const t = Math.min(1, reveal / 0.35);
          card(g, cx, y - (1 - t) * 30, CARD.w, CARD.h, reveal < 0.35 ? null : n, CPU, t);
        } else card(g, cx, y, CARD.w, CARD.h, n, CPU);
      });
      l.you.forEach((n, k) => {
        const isNew = animating && s.last!.you.lane === i && k === l.you.length - 1;
        const y = LANE.y + LANE.h - 10 - CARD.h - k * CARD.step;
        const t = isNew ? Math.min(1, reveal / 0.2) : 1;
        card(g, cx, y + (1 - t) * 30, CARD.w, CARD.h, n, YOU, t);
      });
    });

    // Your hand.
    CARDS.forEach((n, k) => {
      const have = h.yourCards.includes(n);
      const x = HAND_X + k * (HAND.w + 4);
      const up = pick === n ? 10 : 0;
      card(g, x, HAND.y - up, HAND.w, HAND.h, n, YOU, have ? 1 : 0.15);
      if (pick === n) {
        g.strokeStyle = palette.amber;
        g.lineWidth = 3;
        roundRectPath(g, x, HAND.y - up, HAND.w, HAND.h, 7);
        g.stroke();
      }
    });

    g.textAlign = 'center';
    g.font = '600 13px system-ui, sans-serif';
    g.fillStyle = palette.muted;
    const hint = s.handOver
      ? ''
      : pick === null
        ? `Round ${h.round} of 9 · pick a card`
        : `Now tap a lane for your ${pick}`;
    g.fillText(hint, W / 2, HAND.y + HAND.h + 30);
    if (!s.handOver) {
      g.fillText(`The computer has ${h.cpuCards.length} cards left: ${h.cpuCards.join(' ')}`, W / 2, LANE.y + LANE.h + 24);
    }

    if (s.handOver) {
      const r = scoreLanes(h.lanes);
      g.fillStyle = 'rgba(2,6,23,0.82)';
      roundRectPath(g, 30, MID - 80, W - 60, 160, 16);
      g.fill();
      g.fillStyle = r.you > r.cpu ? palette.amber : r.you === r.cpu ? palette.text : '#fb7185';
      g.font = '800 24px system-ui, sans-serif';
      g.fillText(r.you > r.cpu ? 'Hand won!' : r.you === r.cpu ? 'Hand drawn' : 'Hand lost', W / 2, MID - 40);
      g.fillStyle = palette.text;
      g.font = '600 15px system-ui, sans-serif';
      g.fillText(`Lane points ${r.you}–${r.cpu}`, W / 2, MID - 12);
      g.fillText(`Match: hands ${s.you.hands}–${s.cpu.hands} · ${matchScore(s)} points`, W / 2, MID + 12);
      if (!s.done) {
        g.fillStyle = '#0f766e';
        roundRectPath(g, W / 2 - 80, MID + 30, 160, 40, 12);
        g.fill();
        g.fillStyle = palette.text;
        g.font = '800 15px system-ui, sans-serif';
        g.fillText(`Hand ${s.handNo + 1} ›`, W / 2, MID + 56);
      }
    }
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    s = createLanes(rng, toDifficulty(ctx.variant()));
    pick = null;
    reveal = -1;
    endT = -1;
    ctx.onScore(0);
    status();
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    // Dev-only hook for scripts and tests; stripped from production builds.
    (window as unknown as { __lanesState?: () => LanesState }).__lanesState = () => s;
  }

  const play = (lane: number) => {
    if (pick === null || s.handOver || reveal >= 0) return;
    if (s.hand.lanes[lane]!.you.length >= LANE_CAP) {
      beep(ctx.settings.sound, 150, 50, 'triangle');
      return;
    }
    // The computer decides without seeing your card.
    const cpu = cpuChoice(s, rng);
    if (!playRound(s, pick, lane, cpu)) return;
    pick = null;
    reveal = 0;
    beep(ctx.settings.sound, 600, 40, 'square');
    haptic(ctx.settings.vibration, 10);
    if (s.handOver) {
      const r = scoreLanes(s.hand.lanes);
      setTimeout(() => beep(ctx.settings.sound, r.you > r.cpu ? 880 : 220, 250, 'triangle'), 450);
      if (s.done) {
        ctx.onShareText?.(`PocketArcade Three Lanes · hands ${s.you.hands}–${s.cpu.hands} · ${matchScore(s)} points`);
        endT = 0;
      }
    }
    ctx.onScore(matchScore(s));
    status();
    if (!loop.running) render();
  };

  const advanceHand = () => {
    if (!s.handOver || s.done) return;
    nextHand(s, rng);
    beep(ctx.settings.sound, 520, 80, 'triangle');
    status();
    if (!loop.running) render();
  };

  return {
    start: () => loop.start(),
    pause: () => loop.stop(),
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(action: InputAction) {
      if (endT >= 0) return;
      if (action.type === 'pointer') {
        if (action.phase !== 'down') return;
        keyboard = false;
        const { x, y } = action;
        if (s.handOver) return advanceHand();
        if (y >= HAND.y - 12 && y <= HAND.y + HAND.h) {
          const k = Math.floor((x - HAND_X) / (HAND.w + 4));
          const n = CARDS[k];
          if (n !== undefined && s.hand.yourCards.includes(n)) {
            pick = pick === n ? null : n;
            beep(ctx.settings.sound, 500 + n * 30, 25, 'square');
          }
          return;
        }
        if (y >= LANE.y && y <= LANE.y + LANE.h) {
          const i = Math.floor((x - PAD) / (LANE_W + GAP));
          if (i >= 0 && i < 3) play(i);
        }
        return;
      }
      if (action.type === 'digit' && action.value >= 1) {
        keyboard = true;
        if (s.hand.yourCards.includes(action.value)) pick = action.value;
        return;
      }
      if (action.type === 'direction' && action.pressed) {
        keyboard = true;
        if (action.dir === 'left') laneCursor = (laneCursor + 2) % 3;
        else if (action.dir === 'right') laneCursor = (laneCursor + 1) % 3;
        return;
      }
      if (action.type === 'primary') {
        if (s.handOver) return advanceHand();
        play(laneCursor);
      }
    },
    dispose: () => loop.stop(),
  };
}
