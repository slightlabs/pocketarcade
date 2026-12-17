import type { GameContext } from '../shared/contract';
import { box, createCampaign, disc, fit, stroke, W, type G, type Hot, type Spec } from '../shared/campaign';
import { pickStrings } from '../shared/i18n';
import { asking, bid, create, gain, next, result, rival, seal, STEP, total, type State } from './logic';
import { STRINGS } from './strings';

interface View extends State {
  offer: number;
  wait: number;
}
const TINT = ['#fbbf24', '#38bdf8', '#f472b6', '#a78bfa', '#4ade80'];
const WHO = ['#fde047', '#fb923c', '#22d3ee', '#f472b6'];

function thing(g: G, kind: number, x: number, y: number, k: number): void {
  const c = TINT[kind]!;
  const ink = '#1c1917';
  if (kind === 0) {
    disc(g, x, y, 11 * k, c, ink, 2 * k);
    disc(g, x, y, 7.5 * k, '#fff');
    stroke(g, ink, 1.8 * k, x, y - 5 * k, x, y, x + 4 * k, y + 2 * k);
  } else if (kind === 1) {
    g.beginPath();
    g.moveTo(x - 5 * k, y - 11 * k);
    g.lineTo(x + 5 * k, y - 11 * k);
    g.quadraticCurveTo(x + 1 * k, y - 5 * k, x + 8 * k, y);
    g.quadraticCurveTo(x + 9 * k, y + 7 * k, x + 4 * k, y + 11 * k);
    g.lineTo(x - 4 * k, y + 11 * k);
    g.quadraticCurveTo(x - 9 * k, y + 7 * k, x - 8 * k, y);
    g.quadraticCurveTo(x - 1 * k, y - 5 * k, x - 5 * k, y - 11 * k);
    g.fillStyle = c;
    g.fill();
    g.lineWidth = 2 * k;
    g.strokeStyle = ink;
    g.stroke();
    stroke(g, '#fff', 2 * k, x - 6 * k, y + 2 * k, x + 6 * k, y + 2 * k);
  } else if (kind === 2) {
    box(g, x - 12 * k, y - 10 * k, 24 * k, 20 * k, 2 * k, '#b45309', ink, 1.5 * k);
    box(g, x - 8.5 * k, y - 6.5 * k, 17 * k, 13 * k, 1, '#bae6fd');
    disc(g, x + 4 * k, y - 2.5 * k, 2.2 * k, '#fde047');
    stroke(g, c, 3 * k, x - 7 * k, y + 4 * k, x - 2 * k, y, x + 2 * k, y + 4 * k, x + 7 * k, y + 2 * k);
  } else if (kind === 3) {
    g.beginPath();
    g.arc(x, y + 3 * k, 7.5 * k, 0, 7);
    g.lineWidth = 3.5 * k;
    g.strokeStyle = '#fbbf24';
    g.stroke();
    g.beginPath();
    g.moveTo(x - 5 * k, y - 8 * k);
    g.lineTo(x + 5 * k, y - 8 * k);
    g.lineTo(x, y - 1 * k);
    g.closePath();
    g.fillStyle = c;
    g.fill();
  } else {
    box(g, x - 9 * k, y - 11 * k, 18 * k, 22 * k, 2 * k, c, ink, 2 * k);
    stroke(g, ink, 2 * k, x - 5 * k, y - 10 * k, x - 5 * k, y + 10 * k);
    stroke(g, '#fff', 1.8 * k, x - 1 * k, y - 4 * k, x + 5 * k, y - 4 * k, x - 1 * k, y - 4 * k);
  }
}

export default (ctx: GameContext) => createCampaign<View>(ctx, (locale): Spec<View> => {
  const S = pickStrings(STRINGS, locale);
  const who = (s: State, i: number) => (i ? `${S.style[s.lv.rivals[i - 1]!]} ${i}` : S.you);
  return {
    id: 'gavel', title: 'Gavel', colors: ['#5b2333', '#1d0d14', '#7c3048'], names: S.names, rules: S.rules,
    create: (level, attempt) => ({ ...create(level, attempt + 1), offer: 6, wait: 0.8 }),
    head: (s) => S.head(s.at + 1, s.lots.length),
    tick(s, dt, api) {
      if (s.sold || s.over || s.lots[s.at]!.sealed || s.turn === 0) return;
      if ((s.wait -= dt) > 0) return;
      s.wait = 0.7;
      rival(s);
      api.play(s.sold ? 'hit' : 'move');
    },
    result: (s) => {
      const r = result(s);
      return r && { won: r.won, stars: r.stars, note: r.won ? S.won(r.lead) : S.lost(-r.lead) };
    },
    hots(s, api) {
      const out: Hot[] = [];
      if (s.over) return out;
      const you = s.players[0]!;
      const add = (id: string, x: number, y: number, w: number, label: string, on: () => void, fill?: string, off = false) => out.push({ id, x, y, w, h: 52, label, on, fill, off });
      if (s.sold) add('next', 60, 560, 240, S.next, () => {
        next(s);
        s.wait = 0.8;
        s.offer = Math.min(you.money, Math.max(STEP, s.over ? 0 : Math.floor(gain(s, 0) * 0.6)));
      }, '#15803d');
      else if (s.lots[s.at]!.sealed) {
        ([[-5, 10], [-1, 64], [1, 242], [5, 296]] as const).forEach(([by, x]) => add(`o${by}`, x, 500, 50, by > 0 ? `+${by}` : `−${-by}`, () => (s.offer = Math.max(0, Math.min(you.money, s.offer + by)))));
        add('seal', 60, 564, 240, S.seal(s.offer), () => {
          if (seal(s, Math.min(s.offer, you.money))) api.play(s.sold!.who ? 'hit' : 'good');
        }, '#15803d');
      } else {
        const mine = s.turn === 0;
        const go = (n: number) => () => {
          if (bid(s, n)) api.play('good');
          s.wait = 0.7;
        };
        const n = asking(s);
        add('bid', 10, 500, 166, S.bid(n), go(n), '#15803d', !mine || n > you.money);
        add('jump', 184, 500, 166, S.bid(n + 6), go(n + 6), undefined, !mine || n + 6 > you.money);
        add('pass', 60, 564, 240, S.pass, go(0), undefined, !mine);
      }
      return out;
    },
    draw(g, s) {
      const lot = s.lots[s.at]!;
      box(g, 10, 48, W - 20, 116, 10, '#f5e6c8', '#b45309', 3);
      box(g, 22, 60, 92, 92, 8, '#3b1822');
      thing(g, lot.kind, 68, 106, 2.9);
      const t = (text: string, y: number, size: number, col: string) => fit(g, text, 128, y, 212, size, col, 'left', 800);
      t(S.kinds[lot.kind]!, 74, 22, '#3b1822');
      t(S.adds(gain(s, 0)), 101, 18, '#15803d');
      t(lot.fine ? S.fine(lot.fine) : '', 125, 14, '#b45309');
      t(lot.sealed ? S.sealed : S.open, 147, 13, '#7c2d12');
      // Everything still to be sold is public.
      fit(g, S.later, 14, 180, 110, 12, '#fbcfe8', 'left');
      const rest = s.lots.slice(s.at + 1);
      s.players[0]!.have.forEach((_, kind) => {
        const n = rest.filter((l) => l.kind === kind).length;
        thing(g, kind, 138 + kind * 44, 181, 0.7);
        fit(g, String(n), 156 + kind * 44, 182, 20, 14, n ? '#fff' : '#9f7a86');
      });
      s.players.forEach((p, i) => {
        const y = 198 + i * 58;
        const top = s.top === i || s.sold?.who === i;
        box(g, 10, y, W - 20, 52, 9, top ? 'rgba(253,224,71,0.2)' : 'rgba(0,0,0,0.3)', s.turn === i && !s.sold && !lot.sealed ? '#fff' : top ? '#fde047' : undefined, 2);
        disc(g, 25, y + 16, 7, WHO[i]!);
        fit(g, who(s, i), 38, y + 17, 92, 15, '#fff', 'left', 800);
        if (p.style === 'fan') thing(g, p.love, 120, y + 38, 0.55);
        fit(g, `💰 ${p.money}`, 20, y + 38, 80, 14, '#fde68a', 'left');
        p.have.forEach((n, kind) => {
          thing(g, kind, 150 + kind * 36, y + 18, n ? 0.75 : 0.4);
          if (n) fit(g, `×${n}`, 150 + kind * 36, y + 39, 30, 13);
        });
        fit(g, String(total(p)), 340, y + 18, 36, 17, '#86efac', 'right', 800);
        const b = s.sold?.bids;
        fit(g, b ? `(${b[i]})` : p.out && !s.sold && !lot.sealed ? S.out : '', 342, y + 39, 40, 13, '#fca5a5', 'right');
      });
      const y = 462;
      const text = s.sold ? (s.sold.who < 0 ? S.unsold : S.sold(who(s, s.sold.who), s.sold.price)) : lot.sealed ? S.worth(gain(s, 0)) : s.top < 0 ? S.none : S.high(who(s, s.top), s.bid);
      fit(g, text, W / 2, y, 330, 19, '#fde68a', 'center', 800);
      if (!s.sold && !lot.sealed && s.turn) fit(g, S.wait, W / 2, y + 22, 330, 13, '#fbcfe8');
      if (!s.sold && lot.sealed) fit(g, String(s.offer), W / 2, 526, 100, 32, '#fff', 'center', 900);
    },
  };
});
