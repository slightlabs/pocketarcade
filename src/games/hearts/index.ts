import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { palette, prepareContext, roundRectPath } from '../shared/canvas';
import { createRng } from '../shared/math';
import { beep } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { drawButton, hit, type Btn } from '../shared/ui';
import type { Difficulty } from '../shared/difficulty';
import { drawCardBack, drawCardFace, drawFelt } from '../shared/cards';
import {
  cpuPass,
  cpuPlay,
  dealHands,
  finalScore,
  finishTrick,
  gameOver,
  handPoints,
  legalPlays,
  passDir,
  passTarget,
  playCard,
  sortHand,
  type Card,
  type PassDir,
  type TrickState,
} from './logic';
import { STRINGS } from './strings';

export const W = 360;
export const H = 640;
const CW = 44;
const CH = 62;
const HAND_Y = H - CH - 14;
const PASS_BTN: Btn = { x: W / 2 - 80, y: HAND_Y - 70, w: 160, h: 44 };
/** Where each seat's trick card sits. */
const TRICK: { x: number; y: number }[] = [
  { x: W / 2 - CW / 2, y: 300 },
  { x: W / 2 - CW - 34, y: 248 },
  { x: W / 2 - CW / 2, y: 196 },
  { x: W / 2 + 34, y: 248 },
];
/** Where each seat's cards come from / go to. */
const ANCHOR: { x: number; y: number }[] = [
  { x: W / 2 - CW / 2, y: HAND_Y },
  { x: -CW, y: 248 },
  { x: W / 2 - CW / 2, y: -CH },
  { x: W, y: 248 },
];

type Phase = 'pass' | 'play' | 'sweep' | 'summary' | 'over';

export default function createHearts(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const rng = createRng();
  let level: Difficulty = 'normal';
  let handNo = 0;
  let totals = [0, 0, 0, 0];
  let st: TrickState = { hands: dealHands(rng), trick: [], heartsBroken: false, tricks: 0, taken: [[], [], [], []] };
  let phase: Phase = 'pass';
  let dir: PassDir = 'left';
  let picked = new Set<number>();
  let received = new Set<number>();
  let turn = 0;
  let wait = 0;
  let sweepT = 0;
  let sweepTo = 0;
  let lastHand: { points: number[]; moon: number } = { points: [0, 0, 0, 0], moon: -1 };
  const seen = { played: new Set<number>() };
  const shown = new Map<number, { x: number; y: number }>();
  let cursor = 0;
  let keyboard = false;
  let message = '';

  const status = () => ctx.onStatus?.(S.status(handNo + 1, level));

  const handPos = (i: number, n: number) => {
    const step = n > 1 ? Math.min(28, (W - 16 - CW) / (n - 1)) : 0;
    const x0 = W / 2 - (CW + step * (n - 1)) / 2;
    return { x: x0 + i * step, y: HAND_Y };
  };

  const startHand = () => {
    st = { hands: dealHands(rng), trick: [], heartsBroken: false, tricks: 0, taken: [[], [], [], []] };
    seen.played.clear();
    shown.clear();
    picked = new Set();
    received = new Set();
    dir = passDir(handNo);
    cursor = 0;
    if (dir === 'none') beginPlay();
    else {
      phase = 'pass';
      message = S.passPrompt(dir);
    }
    status();
  };

  const beginPlay = () => {
    phase = 'play';
    turn = st.hands.findIndex((h) => h.some((c) => c.suit === 3 && c.rank === 2));
    wait = turn === 0 ? 0 : 0.7;
    message = turn === 0 ? S.yourLead : '';
  };

  const doPass = () => {
    if (picked.size !== 3) return;
    const out: Card[][] = st.hands.map((h, seat) => (seat === 0 ? h.filter((c) => picked.has(c.id)) : cpuPass(h, level, rng)));
    out.forEach((cards, seat) => {
      st.hands[seat] = st.hands[seat]!.filter((c) => !cards.some((x) => x.id === c.id));
    });
    out.forEach((cards, seat) => st.hands[passTarget(seat, dir)]!.push(...cards));
    st.hands.forEach(sortHand);
    received = new Set(out[passTarget(0, dir === 'left' ? 'right' : dir === 'right' ? 'left' : 'across')]!.map((c) => c.id));
    picked = new Set();
    beep(ctx.settings.sound, 520, 60, 'triangle');
    beginPlay();
  };

  const play = (seat: number, card: Card) => {
    const from = seat === 0 ? (shown.get(card.id) ?? ANCHOR[0]!) : ANCHOR[seat]!;
    shown.set(card.id, { ...from });
    playCard(st, seat, card);
    seen.played.add(card.id);
    received.delete(card.id);
    beep(ctx.settings.sound, card.suit === 1 ? 640 : 480, 30, 'triangle', 0.03);
    if (st.trick.length === 4) {
      phase = 'sweep';
      sweepT = -0.9;
      sweepTo = -1;
      message = '';
    } else {
      turn = (turn + 1) % 4;
      wait = turn === 0 ? 0 : 0.55;
      message = turn === 0 ? S.yourTurn : '';
    }
  };

  const endHand = () => {
    lastHand = handPoints(st.taken);
    totals = totals.map((t, i) => t + lastHand.points[i]!);
    ctx.onScore(finalScore(totals));
    phase = 'summary';
    if (lastHand.moon >= 0) beep(ctx.settings.sound, 990, 300, 'triangle', 0.045);
  };

  const continueAfterSummary = () => {
    if (gameOver(totals)) {
      phase = 'over';
      loop.stop();
      render();
      const place = 1 + totals.slice(1).filter((t) => t < totals[0]!).length;
      ctx.onShareText?.(S.share(place, totals[0]!));
      ctx.onGameOver(finalScore(totals));
      return;
    }
    handNo++;
    startHand();
  };

  const update = (dt: number) => {
    const k = Math.min(1, dt * (ctx.settings.reducedMotion ? 60 : 12));
    // Ease your hand and trick cards towards their spots.
    st.hands[0]!.forEach((c, i) => {
      const t = handPos(i, st.hands[0]!.length);
      const y = t.y - (picked.has(c.id) ? 16 : 0);
      const p = shown.get(c.id);
      if (!p) shown.set(c.id, { x: t.x, y: H + 20 });
      else {
        p.x += (t.x - p.x) * k;
        p.y += (y - p.y) * k;
      }
    });
    for (const pl of st.trick) {
      const t = phase === 'sweep' && sweepT > 0 ? ANCHOR[sweepTo]! : TRICK[pl.seat]!;
      const p = shown.get(pl.card.id);
      if (p) {
        p.x += (t.x - p.x) * k;
        p.y += (t.y - p.y) * k;
      }
    }

    if (phase === 'play' && turn !== 0) {
      wait -= dt;
      if (wait <= 0) play(turn, cpuPlay(st, turn, level, rng, seen));
    } else if (phase === 'sweep') {
      sweepT += dt;
      if (sweepT > 0 && sweepTo < 0) {
        sweepTo = finishTrickPreview();
      }
      if (sweepT > 0.35) {
        const w = finishTrick(st);
        if (!st.hands[0]!.length) endHand();
        else {
          phase = 'play';
          turn = w;
          wait = w === 0 ? 0 : 0.6;
          message = w === 0 ? S.yourLead : '';
        }
      }
    }
  };

  /** Winner of the full trick on the table (without closing it). */
  const finishTrickPreview = () => {
    const lead = st.trick[0]!.card.suit;
    let best = st.trick[0]!;
    for (const p of st.trick) if (p.card.suit === lead && (p.card.rank === 1 ? 14 : p.card.rank) > (best.card.rank === 1 ? 14 : best.card.rank)) best = p;
    return best.seat;
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    drawFelt(g, W, H);

    // Opponents: card backs and names with totals.
    const small = { w: 22, h: 31 };
    const nN = st.hands[2]!.length;
    for (let i = 0; i < nN; i++) drawCardBack(g, W / 2 - (small.w + 7 * (nN - 1)) / 2 + i * 7, 8, small.w, small.h);
    const nW = st.hands[1]!.length;
    for (let i = 0; i < nW; i++) drawCardBack(g, 8, 150 + i * 9, small.w, small.h);
    const nE = st.hands[3]!.length;
    for (let i = 0; i < nE; i++) drawCardBack(g, W - 8 - small.w, 150 + i * 9, small.w, small.h);

    g.textBaseline = 'middle';
    g.font = '700 13px system-ui, sans-serif';
    const label = (seat: number, x: number, y: number, align: CanvasTextAlign) => {
      g.textAlign = align;
      g.fillStyle = phase === 'play' && turn === seat ? palette.amber : 'rgba(230,237,247,0.85)';
      g.fillText(`${S.seats[seat]} ${totals[seat]}`, x, y);
    };
    label(2, W / 2, 52, 'center');
    label(1, 8, 136, 'left');
    label(3, W - 8, 136, 'right');
    label(0, W / 2, HAND_Y - 14, 'center');

    // Trick.
    for (const pl of st.trick) {
      const p = shown.get(pl.card.id) ?? TRICK[pl.seat]!;
      drawCardFace(g, pl.card, p.x, p.y, CW, CH);
    }

    // Your hand.
    const legal = phase === 'play' && turn === 0 ? new Set(legalPlays(st, 0).map((c) => c.id)) : null;
    st.hands[0]!.forEach((c, i) => {
      const p = shown.get(c.id) ?? handPos(i, st.hands[0]!.length);
      const ring = keyboard && i === cursor ? palette.amber : received.has(c.id) ? '#2dd4bf' : picked.has(c.id) ? palette.amber : undefined;
      drawCardFace(g, c, p.x, p.y, CW, CH, { dim: legal ? !legal.has(c.id) : false, ring });
    });

    if (phase === 'pass') {
      drawButton(g, PASS_BTN, S.passButton(dir, picked.size), { state: picked.size === 3 ? 'normal' : 'disabled', font: '700 15px system-ui, sans-serif' });
    }
    if (message && phase !== 'summary') {
      g.fillStyle = palette.text;
      g.font = '600 14px system-ui, sans-serif';
      g.textAlign = 'center';
      g.fillText(message, W / 2, phase === 'pass' ? PASS_BTN.y - 18 : 392);
    }
    if (st.heartsBroken && phase !== 'summary') {
      g.fillStyle = '#fca5a5';
      g.font = '600 12px system-ui, sans-serif';
      g.textAlign = 'center';
      g.fillText(S.broken, W / 2, 412);
    }

    if (phase === 'summary' || phase === 'over') {
      g.fillStyle = 'rgba(2,6,23,0.85)';
      roundRectPath(g, 30, 150, W - 60, 250, 16);
      g.fill();
      g.textAlign = 'center';
      g.fillStyle = palette.amber;
      g.font = '800 20px system-ui, sans-serif';
      g.fillText(lastHand.moon >= 0 ? S.moon(S.seats[lastHand.moon]!) : S.handOver(handNo + 1), W / 2, 182);
      g.font = '600 14px system-ui, sans-serif';
      for (let seat = 0; seat < 4; seat++) {
        const y = 222 + seat * 30;
        g.fillStyle = seat === 0 ? palette.text : 'rgba(230,237,247,0.8)';
        g.textAlign = 'left';
        g.fillText(S.seats[seat]!, 56, y);
        g.textAlign = 'right';
        g.fillText(`+${lastHand.points[seat]}`, W / 2 + 40, y);
        g.font = '800 15px system-ui, sans-serif';
        g.fillText(String(totals[seat]), W - 56, y);
        g.font = '600 14px system-ui, sans-serif';
      }
      g.textAlign = 'center';
      g.fillStyle = palette.muted;
      g.font = '13px system-ui, sans-serif';
      g.fillText(gameOver(totals) ? S.final : S.tapToContinue, W / 2, 374);
    }
    g.textBaseline = 'alphabetic';
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    const v = ctx.variant();
    level = v === 'easy' || v === 'hard' ? v : 'normal';
    handNo = 0;
    totals = [0, 0, 0, 0];
    lastHand = { points: [0, 0, 0, 0], moon: -1 };
    keyboard = false;
    startHand();
    ctx.onScore(0);
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    (window as unknown as { __hearts?: () => { st: TrickState; phase: Phase; turn: number; totals: number[] } }).__hearts = () => ({ st, phase, turn, totals });
  }

  const cardAt = (x: number, y: number) => {
    const hand = st.hands[0]!;
    for (let i = hand.length - 1; i >= 0; i--) {
      const p = shown.get(hand[i]!.id) ?? handPos(i, hand.length);
      if (x >= p.x && x <= p.x + CW && y >= p.y && y <= p.y + CH) return i;
    }
    return -1;
  };

  const choose = (i: number) => {
    const card = st.hands[0]![i];
    if (!card) return;
    if (phase === 'pass') {
      if (picked.has(card.id)) picked.delete(card.id);
      else if (picked.size < 3) picked.add(card.id);
      beep(ctx.settings.sound, 600, 20, 'square', 0.015);
    } else if (phase === 'play' && turn === 0) {
      if (legalPlays(st, 0).some((c) => c.id === card.id)) play(0, card);
      else beep(ctx.settings.sound, 150, 50, 'triangle');
    }
  };

  return {
    start: () => loop.start(),
    pause: () => loop.stop(),
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (phase === 'over') return;
      if (a.type === 'pointer') {
        if (a.phase !== 'down') return;
        keyboard = false;
        if (phase === 'summary') return continueAfterSummary();
        if (phase === 'pass' && hit(PASS_BTN, a.x, a.y)) return doPass();
        const i = cardAt(a.x, a.y);
        if (i >= 0) choose(i);
      } else if (a.type === 'direction' && a.pressed) {
        keyboard = true;
        const n = st.hands[0]!.length;
        if (a.dir === 'left') cursor = (cursor + n - 1) % n;
        else if (a.dir === 'right') cursor = (cursor + 1) % n;
        else if (a.dir === 'up' && phase === 'pass') doPass();
      } else if (a.type === 'primary') {
        if (phase === 'summary') return continueAfterSummary();
        if (!keyboard) {
          keyboard = true;
          return;
        }
        cursor = Math.min(cursor, st.hands[0]!.length - 1);
        choose(cursor);
      }
    },
    dispose: () => loop.stop(),
  };
}
