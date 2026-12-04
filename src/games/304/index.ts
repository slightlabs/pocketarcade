import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { clear, palette, prepareContext, roundRectPath } from '../shared/canvas';
import { createRng } from '../shared/math';
import { beep, haptic } from '../shared/sound';
import { toDifficulty } from '../shared/difficulty';
import { createTapper, drawButton, hit, text, wrapText, type Btn } from '../shared/ui';
import { pickStrings } from '../shared/i18n';
import { STRINGS } from './strings';
import {
  bidOptions,
  call,
  chooseCall,
  chooseCard,
  chooseIndicator,
  createMatch,
  finishHand,
  isLegal,
  layIndicator,
  legal,
  matchScore,
  play,
  resolve,
  same,
  sortHand,
  STONES,
  team,
  type Card,
  type Hand,
  type HandResult,
  type Match,
  type TrickResult,
} from './logic';

const W = 400;
const H = 640;
const MONO = 'ui-monospace, Menlo, Consolas, monospace';
const SYM = ['♠︎', '♥︎', '♦︎', '♣︎'];
const RANKS: Record<number, string> = { 11: 'J', 12: 'Q', 13: 'K', 14: 'A' };
const isRed = (s: number) => s === 1 || s === 2;

const HCW = 50;
const HCH = 74;
const HAND_Y = 490;
const TCW = 46;
const TCH = 66;
const CX = W / 2;
const CY = 262;
const SPOT = [
  { x: CX, y: CY + 48 },
  { x: CX + 58, y: CY },
  { x: CX, y: CY - 48 },
  { x: CX - 58, y: CY },
];
const FROM = [
  { x: CX, y: HAND_Y + 20 },
  { x: W + 20, y: CY },
  { x: CX, y: 40 },
  { x: -20, y: CY },
];
const MINUS: Btn = { x: 14, y: 584, w: 52, h: 46 };
const BID: Btn = { x: 72, y: 584, w: 150, h: 46 };
const PLUS: Btn = { x: 228, y: 584, w: 52, h: 46 };
const PASS: Btn = { x: 290, y: 584, w: 96, h: 46 };
const PASS_ONLY: Btn = { x: W / 2 - 70, y: 584, w: 140, h: 46 };
const NEXT_BTN: Btn = { x: W / 2 - 90, y: 584, w: 180, h: 46 };
const AI_DELAY = 0.6;
const BID_DELAY = 0.75;
const TRICK_PAUSE = 1.4;
const SLIDE = 0.18;

type Phase = 'bid' | 'indicator' | 'play' | 'trick' | 'notice' | 'hand';

function drawFace(g: CanvasRenderingContext2D, c: Card, x: number, y: number, w: number, h: number, dim = false): void {
  g.fillStyle = dim ? '#94a3b8' : '#f8fafc';
  roundRectPath(g, x, y, w, h, 6);
  g.fill();
  g.strokeStyle = '#64748b';
  g.lineWidth = 1;
  g.stroke();
  const ink = isRed(c.suit) ? (dim ? '#7f1d1d' : '#dc2626') : dim ? '#334155' : '#0f172a';
  g.fillStyle = ink;
  g.textAlign = 'left';
  g.textBaseline = 'top';
  g.font = '800 16px system-ui, sans-serif';
  g.fillText(RANKS[c.rank] ?? String(c.rank), x + 5, y + 5);
  g.font = '14px system-ui, sans-serif';
  g.fillText(SYM[c.suit]!, x + 5, y + 23);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '28px system-ui, sans-serif';
  g.fillText(SYM[c.suit]!, x + w / 2 + 6, y + h / 2 + 10);
  g.textBaseline = 'alphabetic';
}

function drawBack(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  const grad = g.createLinearGradient(x, y, x + w, y + h);
  grad.addColorStop(0, '#7c2d12');
  grad.addColorStop(1, '#1e3a8a');
  g.fillStyle = grad;
  roundRectPath(g, x, y, w, h, 4);
  g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.4)';
  g.lineWidth = 1;
  roundRectPath(g, x + 2.5, y + 2.5, w - 5, h - 5, 3);
  g.stroke();
}

export default function create304(ctx: GameContext): Game {
  const rng = createRng();
  let S = pickStrings(STRINGS, ctx.locale());
  let m: Match = createMatch(rng, toDifficulty(ctx.variant()));
  let shown: Hand = m.hand;
  let phase: Phase = 'bid';
  let t = 0;
  let ages: number[] = [];
  let message = '';
  let note = '';
  let result: HandResult | null = null;
  let cursor = 0;
  let bidIdx = 0;
  let passFocus = false; // keyboard focus on Pass rather than Bid
  let ended = false;
  const tapper = createTapper();
  let gc: CanvasRenderingContext2D | null = null;

  const status = () => ctx.onStatus?.(S.status(m.hands + 1, m.stones[0], m.stones[1]));
  const myInd = () => (shown.trumper === 0 && shown.indicator ? shown.indicator : null);
  /** Your cards on screen: the hand, then your face-down trump card if it's set aside. */
  const myCards = (): Card[] => {
    const cards = sortHand(shown.hands[0]!, shown.trumper === 0 ? shown.trump : -1);
    const ind = myInd();
    return ind ? [...cards, ind] : cards;
  };

  const layout = () => {
    const cards = myCards();
    const n = cards.length;
    const gap = myInd() ? 10 : 0;
    const step = n > 1 ? Math.min(HCW + 4, (W - 20 - HCW - gap) / (n - 1)) : 0;
    const x0 = (W - (HCW + step * (n - 1) + gap)) / 2;
    return cards.map((c, i) => ({ c, x: x0 + i * step + (gap && i === n - 1 ? gap : 0), w: i === n - 1 ? HCW : step }));
  };

  const yourBidTurn = () => phase === 'bid' && shown.turn === 0;

  const prompt = () => {
    const h = shown;
    if (h.stage === 'bid4' || h.stage === 'bid8') {
      phase = 'bid';
      if (h.turn === 0) {
        const opts = bidOptions(h, 0);
        bidIdx = 0;
        passFocus = h.stage === 'bid8';
        message = opts.length ? (h.stage === 'bid4' ? S.yourBid4 : S.yourBid8) : S.mustPass;
      } else {
        message = S.bidding(h.turn);
        t = BID_DELAY;
      }
    } else if (h.stage === 'indicator') {
      phase = 'indicator';
      cursor = 0;
      if (h.trumper === 0) message = S.layYours;
      else {
        message = S.laying(h.trumper);
        t = 1;
      }
    } else if (h.stage === 'play') {
      phase = 'play';
      promptTurn();
    } else if (h.stage === 'thrown' || h.stage === 'spoilt') {
      note = h.stage === 'thrown' ? S.thrown : S.spoilt;
      finishHand(m, rng);
      phase = 'notice';
      t = 2.4;
    }
  };

  const promptTurn = () => {
    const h = shown;
    if (h.turn === 0) {
      const cards = myCards();
      if (!h.trick.length) message = h.trumper === 0 && !h.open && h.trickNo === 0 ? S.yourLeadNoTrump : S.yourLead;
      else {
        const led = SYM[h.trick[0]!.c.suit]!;
        const follows = h.hands[0]!.some((c) => c.suit === h.trick[0]!.c.suit);
        message = follows || h.open ? S.yourTurn(led) : h.trumper === 0 && myInd() ? S.yourVoidTrumper(led) : S.yourVoid(led);
      }
      if (!cards[cursor] || !isLegal(h, 0, cards[cursor]!)) cursor = Math.max(0, cards.findIndex((c) => isLegal(h, 0, c)));
    } else {
      message = S.toPlay(h.turn);
      t = AI_DELAY;
    }
  };

  const beginHand = () => {
    shown = m.hand;
    ages = [];
    result = null;
    cursor = 0;
    note = '';
    status();
    prompt();
  };

  const doCall = (p: number, amount: number) => {
    call(shown, p, amount);
    beep(ctx.settings.sound, amount ? 600 : 360, 70, 'triangle', 0.04);
    prompt();
  };

  const doLay = (c: Card) => {
    const tp = shown.trumper;
    layIndicator(shown, c);
    beep(ctx.settings.sound, 660, 120, 'triangle');
    note = S.laid(tp);
    prompt();
  };

  const playCard = (p: number, c: Card) => {
    const done = play(shown, p, c);
    ages.push(0);
    beep(ctx.settings.sound, p === 0 ? 520 : 440, 50, 'triangle', 0.04);
    note = '';
    if (done) {
      phase = 'trick';
      t = TRICK_PAUSE;
      // Resolve now so the trick shows the outcome (cards turned up on a cut) while it pauses.
      const pending = shown.trick.slice();
      const r = resolve(shown);
      shown.trick = pending;
      lastResult = r;
      message = S.takes(r.winner, r.points);
      note = r.cut ? S.cut(SYM[shown.trump]!) : r.revealed ? S.revealed(SYM[shown.trump]!) : r.hidden ? S.noCut : '';
      if (r.cut) haptic(ctx.settings.vibration, 25);
      if (team(r.winner) === 0) beep(ctx.settings.sound, 880, 90, 'triangle');
    } else promptTurn();
  };
  let lastResult: TrickResult | null = null;

  const endTrick = () => {
    shown.trick = [];
    ages = [];
    if (shown.stage === 'done') {
      result = finishHand(m, rng);
      phase = 'hand';
      ctx.onScore(matchScore(m));
      const ours = team(shown.trumper) === 0;
      if (result && result.made === ours) beep(ctx.settings.sound, 990, 200, 'triangle');
      else haptic(ctx.settings.vibration, 30);
      status();
    } else {
      phase = 'play';
      promptTurn();
    }
  };

  const finish = () => {
    if (ended) return;
    ended = true;
    loop.stop();
    render();
    ctx.onShareText?.(S.share(m.stones[0] > 0, m.stones[0], m.stones[1]));
    ctx.onGameOver(matchScore(m));
  };

  const advance = () => {
    if (phase !== 'hand' && phase !== 'notice') return;
    if (m.over) finish();
    else beginHand();
  };

  const update = (dt: number) => {
    for (let i = 0; i < ages.length; i++) ages[i]! += dt;
    const h = shown;
    if (phase === 'bid' && h.turn !== 0) {
      t -= dt;
      if (t <= 0) doCall(h.turn, chooseCall(h, h.turn, m.level, rng));
    } else if (phase === 'indicator' && h.trumper !== 0) {
      t -= dt;
      if (t <= 0) doLay(chooseIndicator(h));
    } else if (phase === 'play' && h.turn !== 0) {
      t -= dt;
      if (t <= 0) playCard(h.turn, chooseCard(h, h.turn, m.level, rng));
    } else if (phase === 'trick') {
      t -= dt;
      if (t <= 0) endTrick();
    } else if (phase === 'notice') {
      t -= dt;
      if (t <= 0) advance();
    }
  };

  const callLabel = (p: number) => {
    const h = shown;
    if (phase !== 'bid' && phase !== 'indicator') return '';
    const v = h.calls[p]!;
    return v < 0 ? '' : v ? String(v) : S.pass;
  };

  const drawSeat = (g: CanvasRenderingContext2D, p: number) => {
    const h = shown;
    const n = h.hands[p]!.length;
    const tags = [h.dealer === p ? S.dealer : '', callLabel(p), h.trumper === p && h.trump >= 0 && phase !== 'bid' ? '★' : '']
      .filter(Boolean)
      .join(' · ');
    const active = ((phase === 'play' || phase === 'bid') && h.turn === p) || (phase === 'indicator' && h.trumper === p);
    const col = active ? palette.amber : team(p) === 0 ? palette.cyan : palette.muted;
    if (p === 2) {
      const ind = h.trumper === 2 && h.indicator ? 1 : 0;
      for (let i = 0; i < n; i++) drawBack(g, CX - (n * 11 + 17) / 2 + i * 11, 74, 28, 40);
      if (ind) drawBack(g, CX + (n * 11 + 17) / 2 + 8, 78, 22, 32);
      text(g, S.seats[2]! + (tags ? ` · ${tags}` : ''), CX, 128, '700 13px system-ui, sans-serif', col);
    } else if (p === 0) {
      text(g, S.seats[0]! + (tags ? ` · ${tags}` : ''), CX, HAND_Y - 22, '700 13px system-ui, sans-serif', col);
    } else {
      const x = p === 1 ? W - 46 : 18;
      for (let i = 0; i < n; i++) drawBack(g, x, CY - (n * 9 + 31) / 2 + i * 9, 28, 40);
      if (h.trumper === p && h.indicator) drawBack(g, p === 1 ? x - 26 : x + 32, CY - 16, 22, 32);
      const lx = p === 1 ? W - 32 : 32;
      text(g, S.seats[p]!, lx, CY - 74, '700 13px system-ui, sans-serif', col);
      if (tags) text(g, tags, lx, CY + 74, '700 12px system-ui, sans-serif', col);
    }
  };

  const render = () => {
    gc = prepareContext(ctx.canvas, W, H);
    if (!gc) return;
    const g = gc;
    clear(g, W, H);
    const h = shown;

    // Scoreboard.
    g.fillStyle = palette.panel;
    roundRectPath(g, 10, 8, W - 20, 52, 12);
    g.fill();
    text(g, `${S.us} ${m.stones[0]}`, 22, 26, `800 17px ${MONO}`, palette.cyan, 'left');
    text(g, `${S.them} ${m.stones[1]}`, 22, 46, `800 13px ${MONO}`, palette.muted, 'left');
    text(g, `/ ${STONES} ${S.stones}`, 22 + g.measureText(`${S.them} ${m.stones[1]}`).width + 6, 46, '500 11px system-ui, sans-serif', palette.muted, 'left');
    text(g, h.bid ? S.bidBy(h.bid, h.bidder) : S.noBid, 214, 26, '700 13px system-ui, sans-serif', palette.text);
    if (h.stage === 'play' || h.stage === 'done') text(g, S.pts(h.points[0], h.points[1]), 214, 46, `600 12px ${MONO}`, palette.muted);
    text(g, S.trumps, W - 52, 20, '600 11px system-ui, sans-serif', palette.muted);
    const knowTrump = h.trump >= 0 && (h.open || h.trumper === 0);
    if (knowTrump) {
      g.fillStyle = '#f8fafc';
      roundRectPath(g, W - 72, 28, 40, 26, 6);
      g.fill();
      text(g, SYM[h.trump]!, W - 52, 42, '22px system-ui, sans-serif', isRed(h.trump) ? '#dc2626' : '#0f172a');
      if (!h.open) {
        g.strokeStyle = palette.amber;
        g.setLineDash([3, 3]);
        g.lineWidth = 1.5;
        roundRectPath(g, W - 74, 26, 44, 30, 7);
        g.stroke();
        g.setLineDash([]);
      }
    } else if (h.trump >= 0) drawBack(g, W - 63, 27, 22, 30);
    else text(g, '?', W - 52, 43, `800 18px ${MONO}`, palette.muted);

    for (const p of [1, 2, 3, 0]) drawSeat(g, p);

    // The trick.
    const win = phase === 'trick' && lastResult ? lastResult.winner : -1;
    h.trick.forEach((pl, i) => {
      const k = ctx.settings.reducedMotion ? 1 : Math.min(1, (ages[i] ?? 1) / SLIDE);
      const e = 1 - (1 - k) * (1 - k);
      const x = FROM[pl.p]!.x + (SPOT[pl.p]!.x - FROM[pl.p]!.x) * e - TCW / 2;
      const y = FROM[pl.p]!.y + (SPOT[pl.p]!.y - FROM[pl.p]!.y) * e - TCH / 2;
      if (pl.down) drawBack(g, x, y, TCW, TCH);
      else drawFace(g, pl.c, x, y, TCW, TCH);
      if (win === pl.p) {
        g.strokeStyle = palette.amber;
        g.lineWidth = 3;
        roundRectPath(g, x - 2, y - 2, TCW + 4, TCH + 4, 7);
        g.stroke();
      }
    });

    // Messages.
    if (phase !== 'hand') {
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = '700 15px system-ui, sans-serif';
      g.fillStyle = (phase === 'play' && h.turn === 0) || yourBidTurn() || (phase === 'indicator' && h.trumper === 0) ? palette.amber : palette.text;
      const y = wrapText(g, phase === 'notice' ? note : message, CX, 380, 350, 19);
      if (note && phase !== 'notice') {
        g.font = '600 13px system-ui, sans-serif';
        g.fillStyle = note === S.noCut ? palette.muted : palette.amber;
        wrapText(g, note, CX, y + 2, 350, 18);
      }
    }

    // Your hand.
    const yourTurn = phase === 'play' && h.turn === 0;
    const picking = phase === 'indicator' && h.trumper === 0;
    const ind = myInd();
    layout().forEach(({ c: card, x }, i) => {
      const ok = !yourTurn || isLegal(h, 0, card);
      const focus = (yourTurn || picking) && i === cursor;
      const lift = focus ? 14 : yourTurn && ok ? 4 : 0;
      drawFace(g, card, x, HAND_Y - lift, HCW, HCH, yourTurn && !ok);
      if (ind && same(card, ind)) {
        g.strokeStyle = palette.amber;
        g.setLineDash([4, 3]);
        g.lineWidth = 2;
        roundRectPath(g, x - 1, HAND_Y - lift - 1, HCW + 2, HCH + 2, 7);
        g.stroke();
        g.setLineDash([]);
        text(g, S.trumpTag, x + HCW / 2, HAND_Y + HCH + 10, '800 10px system-ui, sans-serif', palette.amber);
      }
      if (focus) {
        g.strokeStyle = palette.amber;
        g.lineWidth = 3;
        roundRectPath(g, x - 2, HAND_Y - lift - 2, HCW + 4, HCH + 4, 7);
        g.stroke();
      }
    });

    if (yourBidTurn()) {
      const opts = bidOptions(h, 0);
      if (opts.length) {
        bidIdx = Math.min(bidIdx, opts.length - 1);
        drawButton(g, MINUS, '−', { state: bidIdx > 0 ? 'normal' : 'disabled', font: '800 24px system-ui, sans-serif' });
        drawButton(g, BID, S.bid(opts[bidIdx]!), { state: 'selected', focus: !passFocus });
        drawButton(g, PLUS, '+', { state: bidIdx < opts.length - 1 ? 'normal' : 'disabled', font: '800 24px system-ui, sans-serif' });
        drawButton(g, PASS, S.pass, { focus: passFocus });
      } else drawButton(g, PASS_ONLY, S.pass, { focus: true });
    }

    if (phase === 'hand' && result) {
      const ours = team(h.trumper) === 0;
      const good = result.made === ours;
      g.fillStyle = 'rgba(11,21,48,0.95)';
      roundRectPath(g, 24, 160, W - 48, 270, 16);
      g.fill();
      g.strokeStyle = good ? '#4ade80' : palette.red;
      g.lineWidth = 2;
      g.stroke();
      const title = ours ? (result.made ? S.madeOurs : S.failedOurs) : result.made ? S.madeTheirs : S.failedTheirs;
      text(g, title, CX, 196, '800 20px system-ui, sans-serif', good ? '#4ade80' : palette.red);
      g.font = '500 14px system-ui, sans-serif';
      g.fillStyle = palette.text;
      let y = wrapText(g, S.bidLine(h.bid, h.trumper, ours, result.trumperPoints), CX, 232, 310, 19);
      text(g, S.pay(result.payer === 0, result.stones), CX, y + 10, '700 15px system-ui, sans-serif', result.payer === 0 ? palette.red : '#4ade80');
      y += 30;
      if (result.caps) {
        text(g, S.caps, CX, y + 4, '600 13px system-ui, sans-serif', palette.amber);
        y += 22;
      }
      text(g, `${S.us} ${m.stones[0]} · ${S.them} ${m.stones[1]}`, CX, Math.max(y + 30, 370), `800 20px ${MONO}`, palette.text);
      drawButton(g, NEXT_BTN, m.over ? S.result : S.next, { focus: true });
    }
    if (phase === 'notice') text(g, S.tap, CX, 600, '500 13px system-ui, sans-serif', palette.muted);
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    m = createMatch(rng, toDifficulty(ctx.variant()));
    ended = false;
    lastResult = null;
    tapper.cancel();
    beginHand();
    ctx.onScore(matchScore(m));
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    (window as unknown as { __304?: () => unknown }).__304 = () => ({ m, phase, legal: legal(shown, 0) });
  }

  const choose = (i: number) => {
    const card = myCards()[i];
    if (!card) return;
    if (phase === 'indicator' && shown.trumper === 0) {
      doLay(card);
      return;
    }
    if (phase !== 'play' || shown.turn !== 0) return;
    if (!isLegal(shown, 0, card)) {
      beep(ctx.settings.sound, 160, 120, 'square');
      haptic(ctx.settings.vibration, 20);
      return;
    }
    cursor = i;
    playCard(0, card);
  };

  const bidNow = () => {
    const opts = bidOptions(shown, 0);
    doCall(0, opts.length ? opts[Math.min(bidIdx, opts.length - 1)]! : 0);
  };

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
      if (ended) return;
      const cardsActive = (phase === 'play' && shown.turn === 0) || (phase === 'indicator' && shown.trumper === 0);
      if (a.type === 'pointer') {
        const p = tapper.handle(a);
        if (!p) return;
        if (phase === 'notice') advance();
        else if (phase === 'hand') {
          if (hit(NEXT_BTN, p.x, p.y)) advance();
        } else if (yourBidTurn()) {
          const opts = bidOptions(shown, 0);
          if (!opts.length) {
            if (hit(PASS_ONLY, p.x, p.y)) doCall(0, 0);
          } else if (hit(MINUS, p.x, p.y)) bidIdx = Math.max(0, bidIdx - 1);
          else if (hit(PLUS, p.x, p.y)) bidIdx = Math.min(opts.length - 1, bidIdx + 1);
          else if (hit(BID, p.x, p.y)) bidNow();
          else if (hit(PASS, p.x, p.y)) doCall(0, 0);
        } else if (cardsActive) {
          const lay = layout();
          for (let i = lay.length - 1; i >= 0; i--) {
            const l = lay[i]!;
            if (p.x >= l.x && p.x <= l.x + l.w && p.y >= HAND_Y - 16 && p.y <= HAND_Y + HCH) {
              choose(i);
              break;
            }
          }
        }
      } else if (a.type === 'direction' && a.pressed) {
        if (yourBidTurn()) {
          const n = bidOptions(shown, 0).length;
          if (passFocus && (a.dir === 'left' || a.dir === 'right')) passFocus = false;
          else if (a.dir === 'left') bidIdx = Math.max(0, bidIdx - 1);
          else if (a.dir === 'right') bidIdx = Math.min(Math.max(0, n - 1), bidIdx + 1);
          else if (a.dir === 'down') doCall(0, 0);
        } else if (cardsActive && (a.dir === 'left' || a.dir === 'right')) {
          const n = myCards().length;
          cursor = (cursor + (a.dir === 'right' ? 1 : n - 1)) % n;
        }
      } else if (a.type === 'primary') {
        if (phase === 'hand' || phase === 'notice') advance();
        else if (yourBidTurn()) {
          if (passFocus) doCall(0, 0);
          else bidNow();
        }
        else if (cardsActive) choose(cursor);
      }
    },
    dispose: () => loop.stop(),
  };
}
