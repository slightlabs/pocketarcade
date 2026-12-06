import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { palette, prepareContext, roundRectPath } from '../shared/canvas';
import { createRng } from '../shared/math';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { drawButton, hit as inBtn, type Btn } from '../shared/ui';
import { drawCardBack, drawCardFace, drawFelt } from '../shared/cards';
import {
  MIN_BET,
  basicStrategy,
  canDouble,
  canSplit,
  current,
  deal,
  double,
  handValue,
  hit,
  newTable,
  split,
  stand,
  type Card,
  type Move,
  type Table,
} from './logic';
import { STRINGS } from './strings';

export const W = 360;
export const H = 640;
const CW = 56;
const CH = 80;
const DEALER_Y = 64;
const PLAYER_Y = 300;
const SHOE = { x: W - CW - 10, y: -CH };
const CHIPS = [5, 10, 25, 50];
const CHIP_BTNS: Btn[] = CHIPS.map((_, k) => ({ x: 24 + k * 80, y: 470, w: 72, h: 52 }));
const CLEAR_BTN: Btn = { x: 24, y: 540, w: 140, h: 48 };
const DEAL_BTN: Btn = { x: W - 164, y: 540, w: 140, h: 48 };
const ACTION_BTNS: Btn[] = [0, 1, 2, 3].map((k) => ({ x: 12 + k * 86, y: 540, w: 80, h: 52 }));
const HINT_BTN: Btn = { x: W / 2 - 50, y: 476, w: 100, h: 38 };
const MOVES: Move[] = ['hit', 'stand', 'double', 'split'];
const NEXT_BTN: Btn = { x: W / 2 - 90, y: 540, w: 180, h: 52 };

export default function createBlackjack(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const rng = createRng();
  let t: Table = newTable(rng);
  let handsTotal = 10;
  let handNo = 0;
  let bet = 10;
  let lastBet = 10;
  /** Dealer cards revealed so far (the hole card stays hidden while you play). */
  let dealerShown = 1;
  let revealT = 0;
  let hintText = '';
  const shown = new Map<number, { x: number; y: number }>();
  let focus = 0;
  let keyboard = false;
  let over = false;

  const status = () => ctx.onStatus?.(S.status(Math.min(handNo + 1, handsTotal), handsTotal));
  /** Read through a function so TypeScript doesn't keep a narrowed phase after deal()/hit(). */
  const isSettled = () => t.phase === 'settled';
  const allRevealed = () => isSettled() && dealerShown >= t.dealer.length;

  const dealerPos = (i: number, n: number) => ({ x: W / 2 - (CW + 30 * (n - 1)) / 2 + i * 30, y: DEALER_Y });
  const handOrigin = (h: number) => (t.hands.length === 1 ? W / 2 : h === 0 ? W / 4 + 4 : (W * 3) / 4 - 4);
  const playerPos = (h: number, i: number, n: number) => {
    const step = t.hands.length === 1 ? 30 : 20;
    return { x: handOrigin(h) - (CW + step * (n - 1)) / 2 + i * step, y: PLAYER_Y + i * (t.hands.length === 1 ? 0 : 6) };
  };

  const startBet = () => {
    t.phase = 'bet';
    t.hands = [];
    t.dealer = [];
    hintText = '';
    shown.clear();
    bet = Math.min(lastBet, Math.floor(t.chips / MIN_BET) * MIN_BET);
    focus = 1;
    status();
  };

  const doDeal = () => {
    if (t.phase !== 'bet' || bet < MIN_BET) return;
    lastBet = bet;
    deal(t, bet, rng);
    dealerShown = isSettled() ? t.dealer.length : 1;
    revealT = 0;
    hintText = '';
    beep(ctx.settings.sound, 420, 40, 'triangle', 0.03);
    focus = 0;
  };

  const act = (m: Move) => {
    if (t.phase !== 'player') return;
    hintText = '';
    const ok = m === 'hit' ? hit(t, rng) : m === 'stand' ? stand(t, rng) : m === 'double' ? double(t, rng) : split(t, rng);
    if (!ok) {
      beep(ctx.settings.sound, 150, 50, 'triangle');
      return;
    }
    beep(ctx.settings.sound, m === 'stand' ? 330 : 480, 35, 'triangle', 0.03);
    if (isSettled()) {
      dealerShown = 1;
      revealT = 0;
    }
  };

  const showHint = () => {
    if (t.phase !== 'player') return;
    const h = current(t)!;
    const m = basicStrategy(h.cards, t.dealer[0]!, canDouble(t), canSplit(t));
    hintText = S.hint(S.moves[m]);
    beep(ctx.settings.sound, 620, 40, 'triangle', 0.03);
  };

  const next = () => {
    if (!allRevealed()) return;
    handNo++;
    ctx.onScore(t.chips);
    if (handNo >= handsTotal || t.chips < MIN_BET) {
      over = true;
      loop.stop();
      render();
      ctx.onShareText?.(S.share(t.chips, handNo));
      ctx.onGameOver(t.chips);
      return;
    }
    startBet();
  };

  let settledSound = false;
  const update = (dt: number) => {
    const k = Math.min(1, dt * (ctx.settings.reducedMotion ? 60 : 12));
    const place = (c: Card, x: number, y: number) => {
      const p = shown.get(c.id);
      if (!p) shown.set(c.id, { ...SHOE });
      else {
        p.x += (x - p.x) * k;
        p.y += (y - p.y) * k;
      }
    };
    t.dealer.forEach((c, i) => {
      if (i < Math.max(2, dealerShown)) {
        const p = dealerPos(i, Math.max(2, dealerShown));
        place(c, p.x, p.y);
      }
    });
    t.hands.forEach((h, hi) => h.cards.forEach((c, i) => {
      const p = playerPos(hi, i, h.cards.length);
      place(c, p.x, p.y);
    }));
    if (t.phase === 'settled' && dealerShown < t.dealer.length) {
      revealT += dt;
      if (revealT > (dealerShown === 1 ? 0.35 : 0.5)) {
        revealT = 0;
        dealerShown++;
        beep(ctx.settings.sound, 380, 30, 'triangle', 0.025);
      }
      settledSound = false;
    } else if (allRevealed() && !settledSound) {
      settledSound = true;
      ctx.onScore(t.chips);
      if (t.net > 0) {
        beep(ctx.settings.sound, 880, 160, 'triangle', 0.04);
        haptic(ctx.settings.vibration, 25);
      } else if (t.net < 0) beep(ctx.settings.sound, 220, 160, 'sine', 0.035);
    }
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    drawFelt(g, W, H);

    g.textBaseline = 'middle';
    g.textAlign = 'left';
    g.fillStyle = palette.amber;
    g.font = '800 17px system-ui, sans-serif';
    g.fillText(S.chips(t.chips), 14, 22);
    g.textAlign = 'right';
    g.fillStyle = 'rgba(230,237,247,0.8)';
    g.font = '600 13px system-ui, sans-serif';
    g.fillText(S.hand(Math.min(handNo + 1, handsTotal), handsTotal), W - 14, 22);

    // Dealer.
    const revealed = allRevealed() || (t.phase === 'settled' && dealerShown > 1);
    t.dealer.forEach((c, i) => {
      if (i >= Math.max(2, dealerShown)) return;
      const p = shown.get(c.id) ?? dealerPos(i, 2);
      if (i === 1 && !revealed) drawCardBack(g, p.x, p.y, CW, CH);
      else drawCardFace(g, c, p.x, p.y, CW, CH);
    });
    if (t.dealer.length) {
      const v = revealed ? handValue(t.dealer.slice(0, Math.max(2, dealerShown))).total : handValue([t.dealer[0]!]).total;
      g.textAlign = 'center';
      g.fillStyle = 'rgba(230,237,247,0.85)';
      g.font = '700 14px system-ui, sans-serif';
      g.fillText(`${S.dealer} · ${v > 21 ? S.bust : v}`, W / 2, DEALER_Y + CH + 18);
    }

    // Player hands.
    t.hands.forEach((h, hi) => {
      h.cards.forEach((c, i) => {
        const p = shown.get(c.id) ?? playerPos(hi, i, h.cards.length);
        drawCardFace(g, c, p.x, p.y, CW, CH, { ring: t.phase === 'player' && t.hands.length > 1 && hi === t.active ? palette.amber : undefined });
      });
      const v = handValue(h.cards);
      const y = PLAYER_Y + CH + 24 + (t.hands.length > 1 ? h.cards.length * 6 : 0);
      g.textAlign = 'center';
      g.fillStyle = palette.text;
      g.font = '700 14px system-ui, sans-serif';
      g.fillText(`${(v.soft && v.total < 21 ? `${v.total - 10}/` : '') + v.total} · ${S.bet(h.bet)}`, handOrigin(hi), y);
      if (allRevealed() && t.results[hi]) {
        const r = t.results[hi]!;
        g.fillStyle = r === 'blackjack' || r === 'win' ? '#4ade80' : r === 'push' ? palette.amber : '#f87171';
        g.font = '800 18px system-ui, sans-serif';
        g.fillText(S.results[r], handOrigin(hi), y + 24);
      }
    });

    if (t.phase === 'bet') {
      g.textAlign = 'center';
      g.fillStyle = palette.text;
      g.font = '700 15px system-ui, sans-serif';
      g.fillText(S.placeBet, W / 2, 300);
      // Bet chip.
      g.fillStyle = '#b91c1c';
      g.beginPath();
      g.arc(W / 2, 370, 42, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = '#fef3c7';
      g.lineWidth = 4;
      g.setLineDash([8, 6]);
      g.beginPath();
      g.arc(W / 2, 370, 34, 0, Math.PI * 2);
      g.stroke();
      g.setLineDash([]);
      g.fillStyle = '#ffffff';
      g.font = '800 24px system-ui, sans-serif';
      g.fillText(String(bet), W / 2, 371);
      CHIPS.forEach((v, k) => drawButton(g, CHIP_BTNS[k]!, `+${v}`, { state: bet + v > t.chips ? 'disabled' : 'normal', focus: keyboard && focus === k, font: '800 17px system-ui, sans-serif' }));
      drawButton(g, CLEAR_BTN, S.clear, { state: bet ? 'normal' : 'disabled', focus: keyboard && focus === 4, font: '700 15px system-ui, sans-serif' });
      drawButton(g, DEAL_BTN, S.deal, { state: bet >= MIN_BET ? 'selected' : 'disabled', focus: keyboard && focus === 5, font: '800 16px system-ui, sans-serif' });
    } else if (t.phase === 'player') {
      const moves: Move[] = ['hit', 'stand', 'double', 'split'];
      const enabled = [true, true, canDouble(t), canSplit(t)];
      moves.forEach((m, k) =>
        drawButton(g, ACTION_BTNS[k]!, S.moves[m], { state: enabled[k] ? 'normal' : 'disabled', focus: keyboard && focus === k, key: String(k + 1), font: '700 15px system-ui, sans-serif' }),
      );
      drawButton(g, HINT_BTN, S.hintButton, { font: '600 13px system-ui, sans-serif' });
      if (hintText) {
        g.fillStyle = 'rgba(2,6,23,0.7)';
        roundRectPath(g, W / 2 - 120, 430, 240, 32, 10);
        g.fill();
        g.fillStyle = palette.amber;
        g.font = '700 14px system-ui, sans-serif';
        g.textAlign = 'center';
        g.fillText(hintText, W / 2, 447);
      }
    } else if (allRevealed()) {
      g.textAlign = 'center';
      g.fillStyle = t.net > 0 ? '#4ade80' : t.net < 0 ? '#f87171' : palette.amber;
      g.font = '800 22px system-ui, sans-serif';
      g.fillText(t.net > 0 ? `+${t.net}` : t.net < 0 ? `−${-t.net}` : S.even, W / 2, 490);
      const last = handNo + 1 >= handsTotal || t.chips < MIN_BET;
      drawButton(g, NEXT_BTN, last ? S.finish : S.next, { state: 'selected', font: '800 16px system-ui, sans-serif' });
    }
    g.textBaseline = 'alphabetic';
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    handsTotal = ctx.variant() === '25' ? 25 : 10;
    t = newTable(rng);
    handNo = 0;
    lastBet = 10;
    over = false;
    keyboard = false;
    startBet();
    ctx.onScore(t.chips);
    render();
  };
  reset();

  if (import.meta.env.DEV) {
    (window as unknown as { __blackjack?: () => { t: Table; handNo: number; revealed: boolean } }).__blackjack = () => ({ t, handNo, revealed: allRevealed() });
  }

  const addChip = (k: number) => {
    const v = CHIPS[k]!;
    if (bet + v <= t.chips) {
      bet += v;
      beep(ctx.settings.sound, 700, 25, 'square', 0.02);
    }
  };

  return {
    start: () => loop.start(),
    pause: () => loop.stop(),
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (over) return;
      if (a.type === 'pointer') {
        if (a.phase !== 'down') return;
        keyboard = false;
        if (t.phase === 'bet') {
          const k = CHIP_BTNS.findIndex((b) => inBtn(b, a.x, a.y));
          if (k >= 0) return addChip(k);
          if (inBtn(CLEAR_BTN, a.x, a.y)) bet = 0;
          else if (inBtn(DEAL_BTN, a.x, a.y)) doDeal();
        } else if (t.phase === 'player') {
          const k = ACTION_BTNS.findIndex((b) => inBtn(b, a.x, a.y));
          if (k >= 0) act(MOVES[k]!);
          else if (inBtn(HINT_BTN, a.x, a.y)) showHint();
        } else if (inBtn(NEXT_BTN, a.x, a.y)) next();
      } else if (a.type === 'direction' && a.pressed) {
        keyboard = true;
        const n = t.phase === 'bet' ? 6 : 4;
        if (a.dir === 'left') focus = (focus + n - 1) % n;
        else if (a.dir === 'right') focus = (focus + 1) % n;
        else if (a.dir === 'up' && t.phase === 'player') showHint();
      } else if (a.type === 'primary') {
        if (t.phase === 'settled') return next();
        if (!keyboard) {
          keyboard = true;
          return;
        }
        if (t.phase === 'bet') {
          if (focus < 4) addChip(focus);
          else if (focus === 4) bet = 0;
          else doDeal();
        } else act(MOVES[focus % 4]!);
      } else if (a.type === 'digit' && t.phase === 'player' && a.value >= 1 && a.value <= 4) act(MOVES[a.value - 1]!);
    },
    dispose: () => loop.stop(),
  };
}
