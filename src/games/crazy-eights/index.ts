import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { palette, prepareContext, roundRectPath } from '../shared/canvas';
import { createRng } from '../shared/math';
import { beep } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { drawButton, hit, type Btn } from '../shared/ui';
import type { Difficulty } from '../shared/difficulty';
import { SUIT_GLYPHS, drawCardBack, drawCardFace, drawFelt, isRedSuit } from '../shared/cards';
import { canPlay, cardPoints, cpuChoose, deal, draw, finalScore, gameOver, pass, play, playable, roundPoints, sortHand, top, winner, type Card, type EightsState } from './logic';
import { STRINGS } from './strings';

export const W = 360;
export const H = 640;
const CW = 50;
const CH = 70;
const HAND_Y = H - CH - 16;
const STOCK = { x: W / 2 - CW - 12, y: 250 };
const PILE = { x: W / 2 + 12, y: 250 };
const SUIT_BTNS: Btn[] = [0, 1, 2, 3].map((k) => ({ x: W / 2 - 150 + k * 76, y: 420, w: 68, h: 64 }));
/** Where each seat's cards come from. */
const SEAT: { x: number; y: number }[] = [
  { x: W / 2 - CW / 2, y: HAND_Y },
  { x: -CW, y: 160 },
  { x: W, y: 160 },
];

type Phase = 'play' | 'suit' | 'summary' | 'over';

export default function createCrazyEights(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const rng = createRng();
  let level: Difficulty = 'normal';
  let s: EightsState = deal(rng);
  let totals = [0, 0, 0];
  let round = 0;
  let phase: Phase = 'play';
  let wait = 0;
  let passes = 0;
  let pendingEight: Card | null = null;
  let lastRound = { winner: 0, points: 0 };
  /** Suits each player has drawn on (so they lack them), for the hard computer. */
  let lacking: Set<number>[] = [new Set(), new Set(), new Set()];
  /** Animated card in flight: from a seat to the pile, or stock to a hand. */
  let flying: { card: Card; up: boolean; from: { x: number; y: number }; to: { x: number; y: number }; t: number } | null = null;
  let cursor = 0;
  let keyboard = false;
  let message = '';

  const status = () => ctx.onStatus?.(S.status(round + 1, level));

  const handPos = (i: number, n: number) => {
    const step = n > 1 ? Math.min(40, (W - 16 - CW) / (n - 1)) : 0;
    const x0 = W / 2 - (CW + step * (n - 1)) / 2;
    return { x: x0 + i * step, y: HAND_Y };
  };

  const startRound = () => {
    s = deal(rng);
    s.turn = round % 3;
    phase = 'play';
    passes = 0;
    lacking = [new Set(), new Set(), new Set()];
    pendingEight = null;
    flying = null;
    cursor = 0;
    wait = s.turn === 0 ? 0 : 0.8;
    message = s.turn === 0 ? S.yourTurn : '';
    status();
  };

  const afterAction = () => {
    const w = winner(s);
    if (w >= 0) return endRound(w);
    if (passes >= 3) {
      // Nobody can move: the lightest hand takes the round.
      const weights = s.hands.map((h) => h.reduce((t, c) => t + cardPoints(c), 0));
      return endRound(weights.indexOf(Math.min(...weights)));
    }
    wait = s.turn === 0 ? 0 : 0.7;
    message = s.turn === 0 ? (playable(s, 0).length ? S.yourTurn : S.mustDraw) : '';
  };

  const endRound = (w: number) => {
    const points = roundPoints(s, w);
    totals[w]! += points;
    lastRound = { winner: w, points };
    phase = 'summary';
    ctx.onScore(totals[0]!);
    beep(ctx.settings.sound, w === 0 ? 880 : 330, 200, 'triangle', 0.04);
  };

  const doPlay = (seat: number, card: Card, suit?: number) => {
    const from = seat === 0 ? handPos(s.hands[0]!.findIndex((c) => c.id === card.id), s.hands[0]!.length) : SEAT[seat]!;
    if (!play(s, seat, card, suit)) return false;
    passes = 0;
    if (!ctx.settings.reducedMotion) flying = { card, up: true, from, to: PILE, t: 0 };
    beep(ctx.settings.sound, card.rank === 8 ? 760 : 520, 40, 'triangle', 0.035);
    if (card.rank === 8) message = S.suitNamed(seat, S.suits[s.suit]!);
    afterAction();
    if (card.rank === 8 && s.turn !== 0) message = S.suitNamed(seat, S.suits[s.suit]!);
    return true;
  };

  const doDraw = (seat: number) => {
    lacking[seat]!.add(s.suit);
    const c = draw(s, rng);
    if (!c) {
      pass(s);
      passes++;
      message = S.passed(seat);
      afterAction();
      return;
    }
    if (seat === 0) sortHand(s.hands[0]!);
    if (!ctx.settings.reducedMotion) flying = { card: c, up: seat === 0, from: STOCK, to: seat === 0 ? handPos(s.hands[0]!.findIndex((x) => x.id === c.id), s.hands[0]!.length) : SEAT[seat]!, t: 0 };
    beep(ctx.settings.sound, 300, 25, 'square', 0.02);
    if (seat === 0) message = playable(s, 0).length ? S.yourTurn : S.mustDraw;
    wait = 0.45;
  };

  const choose = (i: number) => {
    if (phase !== 'play' || s.turn !== 0 || flying) return;
    const card = s.hands[0]![i];
    if (!card) return;
    if (!canPlay(s, card)) {
      beep(ctx.settings.sound, 150, 50, 'triangle');
      return;
    }
    if (card.rank === 8) {
      pendingEight = card;
      phase = 'suit';
      return;
    }
    doPlay(0, card);
  };

  const nameSuit = (suit: number) => {
    if (phase !== 'suit' || !pendingEight) return;
    const card = pendingEight;
    pendingEight = null;
    phase = 'play';
    doPlay(0, card, suit);
  };

  const continueAfterSummary = () => {
    if (gameOver(totals)) {
      phase = 'over';
      loop.stop();
      render();
      ctx.onShareText?.(S.share(totals[0]!, totals[0]! >= Math.max(...totals)));
      ctx.onGameOver(finalScore(totals));
      return;
    }
    round++;
    startRound();
  };

  const update = (dt: number) => {
    if (flying) {
      flying.t += dt * 4;
      if (flying.t >= 1) flying = null;
      return;
    }
    if (phase !== 'play' || s.turn === 0) return;
    wait -= dt;
    if (wait > 0) return;
    const seat = s.turn;
    const choice = cpuChoose(s, seat, level, rng, lacking);
    if (choice === 'draw') doDraw(seat);
    else doPlay(seat, choice.card, choice.suit);
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    drawFelt(g, W, H);

    // Opponents.
    g.textBaseline = 'middle';
    for (const seat of [1, 2]) {
      const n = s.hands[seat]!.length;
      const left = seat === 1;
      const x = left ? 10 : W - 10 - 34;
      for (let i = 0; i < Math.min(n, 12); i++) drawCardBack(g, x, 120 + i * 8, 34, 48);
      g.fillStyle = s.turn === seat && phase === 'play' ? palette.amber : 'rgba(230,237,247,0.85)';
      g.font = '700 13px system-ui, sans-serif';
      g.textAlign = left ? 'left' : 'right';
      g.fillText(`${S.seats[seat]} · ${totals[seat]}`, left ? 10 : W - 10, 96);
      g.font = '600 12px system-ui, sans-serif';
      g.fillStyle = n === 1 ? '#fca5a5' : 'rgba(230,237,247,0.6)';
      g.fillText(n === 1 ? S.lastCard : S.cards(n), left ? 10 : W - 10, 112);
    }

    // Stock and discard pile.
    if (s.stock.length) {
      for (let i = 0; i < Math.min(4, Math.ceil(s.stock.length / 8)); i++) drawCardBack(g, STOCK.x - i * 1.5, STOCK.y - i * 1.5, CW, CH);
    } else {
      g.strokeStyle = 'rgba(148,163,184,0.35)';
      roundRectPath(g, STOCK.x, STOCK.y, CW, CH, 5);
      g.stroke();
    }
    const canDraw = phase === 'play' && s.turn === 0 && !playable(s, 0).length && !flying;
    if (canDraw) {
      g.strokeStyle = palette.amber;
      g.lineWidth = 3;
      roundRectPath(g, STOCK.x - 4, STOCK.y - 4, CW + 8, CH + 8, 8);
      g.stroke();
    }
    const under = flying?.up && flying.to === PILE ? s.discard[s.discard.length - 2] : top(s);
    if (under) drawCardFace(g, under, PILE.x, PILE.y, CW, CH);
    // Suit to follow (shown when an 8 changed it).
    if (top(s).rank === 8) {
      g.fillStyle = 'rgba(2,6,23,0.75)';
      g.beginPath();
      g.arc(PILE.x + CW + 26, PILE.y + CH / 2, 20, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = isRedSuit(s.suit) ? '#f87171' : '#e2e8f0';
      g.font = '24px system-ui, sans-serif';
      g.textAlign = 'center';
      g.fillText(SUIT_GLYPHS[s.suit]!, PILE.x + CW + 26, PILE.y + CH / 2 + 1);
    }

    // Your hand.
    const hand = s.hands[0]!;
    const myTurn = phase === 'play' && s.turn === 0;
    hand.forEach((c, i) => {
      if (flying && flying.card.id === c.id) return;
      const p = handPos(i, hand.length);
      const ok = myTurn && canPlay(s, c);
      drawCardFace(g, c, p.x, p.y - (ok ? 8 : 0), CW, CH, { dim: myTurn && !ok, ring: keyboard && i === cursor ? palette.amber : undefined });
    });
    g.fillStyle = myTurn ? palette.amber : 'rgba(230,237,247,0.85)';
    g.font = '700 13px system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText(`${S.seats[0]} · ${totals[0]}`, W / 2, HAND_Y - 22);

    if (flying) {
      const e = 1 - (1 - flying.t) ** 3;
      const x = flying.from.x + (flying.to.x - flying.from.x) * e;
      const y = flying.from.y + (flying.to.y - flying.from.y) * e;
      if (flying.up) drawCardFace(g, flying.card, x, y, CW, CH);
      else drawCardBack(g, x, y, CW, CH);
    }

    if (message && phase === 'play') {
      g.fillStyle = palette.text;
      g.font = '600 14px system-ui, sans-serif';
      g.textAlign = 'center';
      g.fillText(message, W / 2, 360);
    }

    if (phase === 'suit') {
      g.fillStyle = 'rgba(2,6,23,0.8)';
      roundRectPath(g, 16, 372, W - 32, 128, 14);
      g.fill();
      g.fillStyle = palette.text;
      g.font = '700 15px system-ui, sans-serif';
      g.textAlign = 'center';
      g.fillText(S.pickSuit, W / 2, 396);
      SUIT_BTNS.forEach((b, k) => {
        drawButton(g, b, SUIT_GLYPHS[k]!, { focus: keyboard && cursor === k, font: '30px system-ui, sans-serif' });
      });
    }

    if (phase === 'summary' || phase === 'over') {
      g.fillStyle = 'rgba(2,6,23,0.85)';
      roundRectPath(g, 30, 170, W - 60, 220, 16);
      g.fill();
      g.textAlign = 'center';
      g.fillStyle = palette.amber;
      g.font = '800 20px system-ui, sans-serif';
      g.fillText(S.roundWon(lastRound.winner, lastRound.points), W / 2, 204);
      g.font = '600 15px system-ui, sans-serif';
      for (let seat = 0; seat < 3; seat++) {
        const y = 248 + seat * 32;
        g.fillStyle = seat === lastRound.winner ? palette.amber : palette.text;
        g.textAlign = 'left';
        g.fillText(S.seats[seat]!, 60, y);
        g.textAlign = 'right';
        g.font = '800 16px system-ui, sans-serif';
        g.fillText(String(totals[seat]), W - 60, y);
        g.font = '600 15px system-ui, sans-serif';
      }
      g.textAlign = 'center';
      g.fillStyle = palette.muted;
      g.font = '13px system-ui, sans-serif';
      g.fillText(gameOver(totals) ? S.final : S.tapToContinue, W / 2, 362);
    }
    g.textBaseline = 'alphabetic';
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    const v = ctx.variant();
    level = v === 'easy' || v === 'hard' ? v : 'normal';
    totals = [0, 0, 0];
    round = 0;
    keyboard = false;
    startRound();
    ctx.onScore(0);
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    (window as unknown as { __eights?: () => { s: EightsState; phase: Phase; totals: number[]; flying: boolean } }).__eights = () => ({ s, phase, totals, flying: !!flying });
  }

  const cardAt = (x: number, y: number) => {
    const hand = s.hands[0]!;
    for (let i = hand.length - 1; i >= 0; i--) {
      const p = handPos(i, hand.length);
      if (x >= p.x && x <= p.x + CW && y >= p.y - 10 && y <= p.y + CH) return i;
    }
    return -1;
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
        if (phase === 'suit') {
          const k = SUIT_BTNS.findIndex((b) => hit(b, a.x, a.y));
          if (k >= 0) nameSuit(k);
          return;
        }
        if (s.turn === 0 && !flying && a.x >= STOCK.x && a.x <= STOCK.x + CW && a.y >= STOCK.y && a.y <= STOCK.y + CH) {
          if (!playable(s, 0).length) doDraw(0);
          else beep(ctx.settings.sound, 150, 50, 'triangle');
          return;
        }
        const i = cardAt(a.x, a.y);
        if (i >= 0) choose(i);
      } else if (a.type === 'direction' && a.pressed) {
        keyboard = true;
        const n = phase === 'suit' ? 4 : s.hands[0]!.length;
        if (a.dir === 'left') cursor = (cursor + n - 1) % n;
        else if (a.dir === 'right') cursor = (cursor + 1) % n;
        else if (a.dir === 'down' && phase === 'play' && s.turn === 0 && !flying && !playable(s, 0).length) doDraw(0);
      } else if (a.type === 'primary') {
        if (phase === 'summary') return continueAfterSummary();
        if (!keyboard) {
          keyboard = true;
          return;
        }
        if (phase === 'suit') return nameSuit(cursor % 4);
        if (s.turn === 0 && !flying && !playable(s, 0).length) return doDraw(0);
        cursor = Math.min(cursor, s.hands[0]!.length - 1);
        choose(cursor);
      }
    },
    dispose: () => loop.stop(),
  };
}
