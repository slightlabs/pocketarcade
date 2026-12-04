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
  chooseCard,
  chooseTrump,
  collect,
  createMatch,
  finishHand,
  handOver,
  isLegal,
  legal,
  matchScore,
  play,
  setTrump,
  sortHand,
  TARGET,
  team,
  winning,
  type Card,
  type Hand,
  type HandResult,
  type Match,
  type Suit,
} from './logic';

const W = 400;
const H = 640;
const MONO = 'ui-monospace, Menlo, Consolas, monospace';
const SYM = ['♠︎', '♥︎', '♦︎', '♣︎'];
const RANKS: Record<number, string> = { 11: 'J', 12: 'Q', 13: 'K', 14: 'A' };
const isRed = (s: number) => s === 1 || s === 2;

// Your hand.
const HCW = 54;
const HCH = 78;
const HAND_Y = 486;
// Cards on the table.
const TCW = 46;
const TCH = 66;
const CX = W / 2;
const CY = 268;
/** Where each seat's card lands in the middle, and where it slides in from. */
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
const SUIT_BTNS: Btn[] = [0, 1, 2, 3].map((i) => ({ x: 34 + i * 86, y: 584, w: 74, h: 48 }));
const NEXT_BTN: Btn = { x: W / 2 - 90, y: 584, w: 180, h: 46 };
const AI_DELAY = 0.6;
const TRICK_PAUSE = 1.15;
const SLIDE = 0.18;

type Phase = 'trump' | 'announce' | 'play' | 'trick' | 'hand';

function drawFace(g: CanvasRenderingContext2D, c: Card, x: number, y: number, w: number, h: number, dim = false): void {
  g.fillStyle = dim ? '#94a3b8' : '#f8fafc';
  roundRectPath(g, x, y, w, h, 6);
  g.fill();
  g.strokeStyle = '#64748b';
  g.lineWidth = 1;
  g.stroke();
  const ink = isRed(c.suit) ? (dim ? '#7f1d1d' : '#dc2626') : dim ? '#334155' : '#0f172a';
  const label = RANKS[c.rank] ?? String(c.rank);
  g.fillStyle = ink;
  g.textAlign = 'left';
  g.textBaseline = 'top';
  g.font = `800 ${w > 50 ? 17 : 15}px system-ui, sans-serif`;
  g.fillText(label, x + 5, y + 5);
  g.font = `${w > 50 ? 15 : 13}px system-ui, sans-serif`;
  g.fillText(SYM[c.suit]!, x + 5, y + (w > 50 ? 24 : 21));
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `${w > 50 ? 30 : 26}px system-ui, sans-serif`;
  g.fillText(SYM[c.suit]!, x + w / 2 + 6, y + h / 2 + 10);
  g.textBaseline = 'alphabetic';
}

function drawBack(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  const grad = g.createLinearGradient(x, y, x + w, y + h);
  grad.addColorStop(0, '#0f766e');
  grad.addColorStop(1, '#1e3a8a');
  g.fillStyle = grad;
  roundRectPath(g, x, y, w, h, 4);
  g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.4)';
  g.lineWidth = 1;
  roundRectPath(g, x + 2.5, y + 2.5, w - 5, h - 5, 3);
  g.stroke();
}

export default function createOmi(ctx: GameContext): Game {
  const rng = createRng();
  let S = pickStrings(STRINGS, ctx.locale());
  let m: Match = createMatch(rng, toDifficulty(ctx.variant()));
  let shown: Hand = m.hand; // the hand on screen (the finished one during the summary)
  let phase: Phase = 'trump';
  let t = 0;
  let ages: number[] = []; // seconds since each card in the trick was played
  let message = '';
  let result: (HandResult & { carried: number }) | null = null;
  let cursor = 0;
  let ended = false;
  const tapper = createTapper();

  const status = () => ctx.onStatus?.(S.status(m.hands + 1, m.points[0], m.points[1]));

  const myCards = () => sortHand(shown.hands[0]!, shown.trump);

  const handLayout = () => {
    const cards = myCards();
    const n = cards.length;
    const step = n > 1 ? Math.min(HCW + 4, (W - 20 - HCW) / (n - 1)) : 0;
    const x0 = (W - (HCW + step * (n - 1))) / 2;
    return cards.map((c, i) => ({ c, x: x0 + i * step, w: i === n - 1 ? HCW : step }));
  };

  const beginHand = () => {
    shown = m.hand;
    ages = [];
    result = null;
    cursor = 0;
    status();
    if (shown.caller === 0) {
      phase = 'trump';
      message = S.chooseTrumps;
    } else {
      phase = 'trump';
      t = 1.1;
      message = S.choosing(shown.caller);
    }
  };

  const nameTrump = (suit: Suit) => {
    setTrump(shown, suit);
    message = S.chose(shown.caller, SYM[suit]!);
    beep(ctx.settings.sound, 660, 120, 'triangle');
    phase = 'announce';
    t = 1.4;
    cursor = 0;
  };

  const promptTurn = () => {
    if (shown.turn === 0) {
      message = shown.trick.length ? S.yourTurn(SYM[shown.trick[0]!.c.suit]!) : S.yourLead;
      const cards = myCards();
      const ok = cards.findIndex((c) => isLegal(shown, 0, c));
      if (!isLegal(shown, 0, cards[cursor] ?? cards[0]!)) cursor = Math.max(0, ok);
      cursor = Math.min(cursor, cards.length - 1);
    } else {
      message = S.toPlay(shown.turn);
      t = AI_DELAY;
    }
  };

  const playCard = (p: number, c: Card) => {
    const done = play(shown, p, c);
    ages.push(0);
    beep(ctx.settings.sound, p === 0 ? 520 : 440, 50, 'triangle', 0.04);
    if (done) {
      const w = winning(shown.trick, shown.trump).p;
      message = S.takes(w);
      phase = 'trick';
      t = TRICK_PAUSE;
    } else promptTurn();
  };

  const endTrick = () => {
    const w = collect(shown);
    ages = [];
    if (team(w) === 0) beep(ctx.settings.sound, 880, 90, 'triangle');
    if (handOver(shown)) {
      result = finishHand(m, rng);
      phase = 'hand';
      cursor = 0;
      ctx.onScore(matchScore(m));
      if (result.winner === 0) beep(ctx.settings.sound, 990, 200, 'triangle');
      else if (result.winner === 1) haptic(ctx.settings.vibration, 30);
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
    const won = m.points[0] > m.points[1];
    ctx.onShareText?.(S.share(won, m.points[0], m.points[1]));
    ctx.onGameOver(matchScore(m));
  };

  const advance = () => {
    if (phase !== 'hand') return;
    if (m.over) finish();
    else beginHand();
  };

  const update = (dt: number) => {
    for (let i = 0; i < ages.length; i++) ages[i]! += dt;
    if (phase === 'trump') {
      if (shown.caller !== 0) {
        t -= dt;
        if (t <= 0) nameTrump(chooseTrump(shown.hands[shown.caller]!, m.level, rng));
      }
    } else if (phase === 'announce') {
      t -= dt;
      if (t <= 0) {
        phase = 'play';
        promptTurn();
      }
    } else if (phase === 'play') {
      if (shown.turn !== 0) {
        t -= dt;
        if (t <= 0) playCard(shown.turn, chooseCard(shown, shown.turn, m.level, rng));
      }
    } else if (phase === 'trick') {
      t -= dt;
      if (t <= 0) endTrick();
    }
  };

  const drawSeat = (p: number) => {
    const h = shown;
    const n = h.hands[p]!.length;
    const name = S.seats[p]!;
    const tag = (h.dealer === p ? ` · ${S.dealer}` : '') + (h.trump >= 0 && h.caller === p ? ` · ${SYM[h.trump]}` : '');
    const active = (phase === 'play' && h.turn === p) || (phase === 'trump' && h.caller === p);
    const col = active ? palette.amber : team(p) === 0 ? palette.cyan : palette.muted;
    if (p === 2) {
      for (let i = 0; i < n; i++) drawBack(g(), CX - (n * 12 + 16) / 2 + i * 12, 80, 28, 40);
      text(g(), name + tag, CX, 134, `700 13px system-ui, sans-serif`, col);
    } else if (p === 0) {
      text(g(), name + tag, CX, HAND_Y - 18, `700 13px system-ui, sans-serif`, col);
    } else {
      const x = p === 1 ? W - 46 : 18;
      for (let i = 0; i < n; i++) drawBack(g(), x, CY - (n * 10 + 30) / 2 + i * 10, 28, 40);
      const lx = p === 1 ? W - 32 : 32;
      text(g(), name, lx, CY - 72, `700 13px system-ui, sans-serif`, col);
      if (tag) text(g(), tag.slice(3), lx, CY + 76, `600 11px system-ui, sans-serif`, col);
    }
  };

  let gc: CanvasRenderingContext2D | null = null;
  const g = () => gc!;

  const render = () => {
    gc = prepareContext(ctx.canvas, W, H);
    if (!gc) return;
    const c = gc;
    clear(c, W, H);
    const h = shown;

    // Scoreboard.
    c.fillStyle = palette.panel;
    roundRectPath(c, 10, 8, W - 20, 52, 12);
    c.fill();
    text(c, `${S.us} ${m.points[0]}`, 24, 26, `800 18px ${MONO}`, palette.cyan, 'left');
    text(c, `${S.them} ${m.points[1]}`, 24, 46, `800 14px ${MONO}`, palette.muted, 'left');
    text(c, S.firstTo(TARGET), 150, 46, `500 11px system-ui, sans-serif`, palette.muted, 'left');
    text(c, `${S.tricks} ${h.tricks[0]}–${h.tricks[1]}`, 220, 26, `700 14px ${MONO}`, palette.text, 'center');
    if (m.carry) text(c, `+${m.carry}`, 220, 46, `700 12px ${MONO}`, palette.amber, 'center');
    text(c, S.trumps, W - 58, 22, `600 11px system-ui, sans-serif`, palette.muted, 'center');
    if (h.trump >= 0) {
      c.fillStyle = '#f8fafc';
      roundRectPath(c, W - 78, 30, 40, 26, 6);
      c.fill();
      text(c, SYM[h.trump]!, W - 58, 44, '22px system-ui, sans-serif', isRed(h.trump) ? '#dc2626' : '#0f172a');
    } else text(c, '?', W - 58, 44, `800 18px ${MONO}`, palette.muted);

    for (const p of [1, 2, 3, 0]) drawSeat(p);

    // The trick.
    const win = h.trick.length === 4 ? winning(h.trick, h.trump) : null;
    h.trick.forEach((pl, i) => {
      const k = ctx.settings.reducedMotion ? 1 : Math.min(1, (ages[i] ?? 1) / SLIDE);
      const e = 1 - (1 - k) * (1 - k);
      const x = FROM[pl.p]!.x + (SPOT[pl.p]!.x - FROM[pl.p]!.x) * e - TCW / 2;
      const y = FROM[pl.p]!.y + (SPOT[pl.p]!.y - FROM[pl.p]!.y) * e - TCH / 2;
      drawFace(c, pl.c, x, y, TCW, TCH);
      if (win && win.p === pl.p) {
        c.strokeStyle = palette.amber;
        c.lineWidth = 3;
        roundRectPath(c, x - 2, y - 2, TCW + 4, TCH + 4, 7);
        c.stroke();
      }
    });

    // Message.
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '700 15px system-ui, sans-serif';
    c.fillStyle = phase === 'play' && h.turn === 0 ? palette.amber : palette.text;
    if (phase !== 'hand') wrapText(c, message, CX, 400, 340, 20);

    // Your hand.
    const yourTurn = phase === 'play' && h.turn === 0;
    handLayout().forEach(({ c: card, x }, i) => {
      const ok = !yourTurn || isLegal(h, 0, card);
      const lift = yourTurn && i === cursor ? 14 : yourTurn && ok ? 4 : 0;
      drawFace(c, card, x, HAND_Y - lift, HCW, HCH, yourTurn && !ok);
      if (yourTurn && i === cursor) {
        c.strokeStyle = palette.amber;
        c.lineWidth = 3;
        roundRectPath(c, x - 2, HAND_Y - lift - 2, HCW + 4, HCH + 4, 7);
        c.stroke();
      }
    });

    if (phase === 'trump' && h.caller === 0) {
      SUIT_BTNS.forEach((b, i) => {
        drawButton(c, b, '', { focus: i === cursor, key: String(i + 1) });
        text(c, SYM[i]!, b.x + b.w / 2, b.y + b.h / 2 + 1, '28px system-ui, sans-serif', isRed(i) ? '#f87171' : palette.text);
      });
    }

    if (phase === 'hand' && result) {
      c.fillStyle = 'rgba(11,21,48,0.94)';
      roundRectPath(c, 24, 170, W - 48, 250, 16);
      c.fill();
      c.strokeStyle = result.winner === 0 ? '#4ade80' : result.winner === 1 ? palette.red : palette.muted;
      c.lineWidth = 2;
      c.stroke();
      const title = result.winner === 0 ? S.handWon : result.winner === 1 ? S.handLost : S.handTied;
      text(c, title, CX, 206, '800 20px system-ui, sans-serif', result.winner === 0 ? '#4ade80' : result.winner === 1 ? palette.red : palette.text);
      text(c, S.trickLine(h.tricks[0], h.tricks[1]), CX, 242, '600 15px system-ui, sans-serif', palette.text);
      const why =
        result.winner < 0 ? S.tiedNote : result.kapothi ? S.kapothi(result.points) : result.beatCaller ? S.beatCaller(result.points) : S.calledWon(result.points);
      c.font = '500 14px system-ui, sans-serif';
      c.fillStyle = palette.muted;
      let y = wrapText(c, why, CX, 274, 300, 19);
      if (result.carried) {
        text(c, S.carried(result.carried), CX, y + 4, '600 14px system-ui, sans-serif', palette.amber);
        y += 24;
      }
      text(c, `${S.us} ${m.points[0]} · ${S.them} ${m.points[1]}`, CX, Math.max(y + 22, 360), `800 20px ${MONO}`, palette.text);
      drawButton(c, NEXT_BTN, m.over ? S.result : S.next, { focus: true });
    }
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    m = createMatch(rng, toDifficulty(ctx.variant()));
    ended = false;
    tapper.cancel();
    beginHand();
    ctx.onScore(0);
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    (window as unknown as { __omi?: () => unknown }).__omi = () => ({ m, phase, legal: legal(shown, 0) });
  }

  const tryPlay = (i: number) => {
    const card = myCards()[i];
    if (!card || phase !== 'play' || shown.turn !== 0) return;
    if (!isLegal(shown, 0, card)) {
      beep(ctx.settings.sound, 160, 120, 'square');
      haptic(ctx.settings.vibration, 20);
      return;
    }
    cursor = i;
    playCard(0, card);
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
      const choosing = phase === 'trump' && shown.caller === 0;
      if (a.type === 'pointer') {
        const p = tapper.handle(a);
        if (!p) return;
        if (choosing) {
          const i = SUIT_BTNS.findIndex((b) => hit(b, p.x, p.y));
          if (i >= 0) nameTrump(i as Suit);
        } else if (phase === 'hand') {
          if (hit(NEXT_BTN, p.x, p.y)) advance();
        } else if (phase === 'play' && shown.turn === 0) {
          const lay = handLayout();
          for (let i = lay.length - 1; i >= 0; i--) {
            const l = lay[i]!;
            if (p.x >= l.x && p.x <= l.x + (i === lay.length - 1 ? HCW : l.w) && p.y >= HAND_Y - 16 && p.y <= HAND_Y + HCH) {
              tryPlay(i);
              break;
            }
          }
        }
      } else if (a.type === 'direction' && a.pressed) {
        const n = choosing ? 4 : phase === 'play' && shown.turn === 0 ? myCards().length : 0;
        if (!n || (a.dir !== 'left' && a.dir !== 'right')) return;
        cursor = (cursor + (a.dir === 'right' ? 1 : n - 1)) % n;
      } else if (a.type === 'primary') {
        if (choosing) nameTrump(cursor as Suit);
        else if (phase === 'hand') advance();
        else tryPlay(cursor);
      } else if (a.type === 'digit' && choosing && a.value >= 1 && a.value <= 4) nameTrump((a.value - 1) as Suit);
    },
    dispose: () => loop.stop(),
  };
}
