import type { GameContext } from '../shared/contract';
import { box, createCampaign, disc, fit, W, type G, type Hot, type Spec } from '../shared/campaign';
import { pickStrings } from '../shared/i18n';
import { create, GATES, moves, N, play, result, SCROLLS, targets, think, type State } from './logic';
import { STRINGS } from './strings';

interface View extends State {
  card: number;
  from: number;
  wait: number;
}
const U = 52;
const X0 = 12;
const Y0 = 130;
const RED = '#c2410c';
const BLUE = '#1d4ed8';

export default (ctx: GameContext) => createCampaign<View>(ctx, (locale): Spec<View> => {
  const S = pickStrings(STRINGS, locale);
  const scroll = (g: G, card: number, x: number, y: number, w: number, h: number, foe: boolean, on: boolean) => {
    box(g, x, y, w, h, 6, '#f5e9cf', on ? '#fde047' : '#7c5a2c', on ? 4 : 2);
    const u = Math.min((h - 20) / 5, (w - 8) / 5);
    const left = x + (w - u * 5) / 2;
    for (let k = 0; k < 25; k++) {
      const dx = ((k % 5) - 2) * (foe ? -1 : 1);
      const dy = (2 - Math.floor(k / 5)) * (foe ? -1 : 1);
      const hit = SCROLLS[card]!.some(([a, b]) => a === dx && b === dy);
      box(g, left + (k % 5) * u + 0.5, y + 4 + Math.floor(k / 5) * u + 0.5, u - 1, u - 1, 1, k === 12 ? '#292524' : hit ? (foe ? RED : BLUE) : '#e2d2ab');
    }
    fit(g, S.scrolls[card]!, x + w / 2, y + h - 8, w - 8, 12, '#3b2a12', 'center', 800);
  };
  return {
    id: 'five-scrolls', title: 'Five Scrolls', colors: ['#4a2c3d', '#180f17', '#6b4058'], names: S.names, rules: S.rules,
    create: (level, attempt) => {
      const s = create(level, attempt + 1);
      return { ...s, card: s.hands[0][0]!, from: -1, wait: 0.8 };
    },
    head: (s) => (s.turn ? S.rival : S.you),
    tick(s, dt, api) {
      if (!s.turn || s.winner >= 0 || (s.wait -= dt) > 0) return;
      const m = think(s, s.lv.depth, s.lv.slip);
      const took = m.to >= 0 && s.board[m.to]! > 0;
      play(s, m);
      s.wait = 0.8;
      api.play(took ? 'bad' : 'move');
    },
    result: (s) => {
      const r = result(s);
      return r && { ...r, note: r.won ? S.how[s.how as 'master' | 'gate'] : S.lost[s.how!] };
    },
    hots(s, api) {
      const mine = s.turn === 0 && s.winner < 0;
      const lit = new Set(mine && s.from >= 0 ? targets(s, s.from, s.card) : []);
      const out: Hot[] = s.board.map((p, i): Hot => {
        const x = X0 + (i % N) * U;
        const y = Y0 + Math.floor(i / N) * U;
        const mx = x + U / 2;
        const my = y + U / 2;
        return {
          id: `c${i}`, x, y, w: U, h: U,
          draw: (g) => {
            if (lit.has(i)) box(g, x + 3, y + 3, U - 6, U - 6, 6, 'rgba(96,165,250,0.55)', '#1d4ed8', 2);
            if (p === 9) {
              disc(g, mx + 2, my + 3, 19, 'rgba(0,0,0,0.25)');
              disc(g, mx, my, 18, '#78716c', '#44403c');
              disc(g, mx, my, 12, '#a8a29e');
            } else if (p) {
              const r = Math.abs(p) === 2 ? 20 : 15;
              disc(g, mx + 1, my + 3, r, 'rgba(0,0,0,0.3)');
              disc(g, mx, my, r, p > 0 ? BLUE : RED, s.from === i ? '#fde047' : '#fff', s.from === i ? 4 : 2);
              if (Math.abs(p) === 2) {
                g.beginPath();
                g.moveTo(mx - 11, my + 7);
                g.lineTo(mx - 12, my - 6);
                g.lineTo(mx - 5, my);
                g.lineTo(mx, my - 10);
                g.lineTo(mx + 5, my);
                g.lineTo(mx + 12, my - 6);
                g.lineTo(mx + 11, my + 7);
                g.closePath();
                g.fillStyle = '#fde047';
                g.fill();
              } else disc(g, mx, my, 5, 'rgba(255,255,255,0.85)');
            }
          },
          on: () => {
            if (!mine) return;
            if (lit.has(i)) {
              const took = p < 0;
              play(s, { card: s.card, from: s.from, to: i });
              s.from = -1;
              s.card = s.hands[0][0]!;
              s.wait = 0.8;
              api.play(took ? 'hit' : 'move');
            } else if (p === 1 || p === 2) {
              s.from = i;
              // Switch to the other scroll when this piece can only use that one.
              if (!targets(s, i, s.card).length) s.card = s.hands[0].find((c) => targets(s, i, c).length) ?? s.card;
            } else s.from = -1;
          },
        };
      });
      s.hands[0].forEach((card, i) => out.push({ id: `s${i}`, x: 12 + i * 134, y: 402, w: 126, h: 112, on: () => (s.card = card), draw: (g) => scroll(g, card, 12 + i * 134, 402, 126, 112, false, mine && s.card === card) }));
      if (mine && !moves(s).length) out.push({ id: 'pass', x: 60, y: 566, w: 240, h: 50, label: S.pass, fill: '#15803d', on: () => {
        play(s, { card: s.card, from: -1, to: -1 });
        s.card = s.hands[0][0]!;
        s.wait = 0.8;
        api.play('move');
      } });
      return out;
    },
    draw(g, s) {
      s.hands[1].forEach((card, i) => scroll(g, card, 60 + i * 92, 48, 84, 74, true, false));
      fit(g, S.foe, 30, 85, 48, 13, '#fdba74');
      box(g, X0 - 4, Y0 - 4, U * N + 8, U * N + 8, 8, '#5b3a1e');
      s.board.forEach((_, i) => box(g, X0 + (i % N) * U + 1, Y0 + Math.floor(i / N) * U + 1, U - 2, U - 2, 4, i === GATES[0] ? '#b9c9ea' : i === GATES[1] ? '#eec0a5' : (i % 2 ? '#e5cf9e' : '#eedcb3'), s.last && (s.last.from === i || s.last.to === i) ? '#a16207' : undefined, 3));
      // The scroll on the table turns to face whoever takes it next.
      fit(g, S.spare, 316, 208, 72, 13, s.turn ? '#fdba74' : '#93c5fd');
      scroll(g, s.spare, 280, 218, 72, 82, s.turn === 1, false);
      const stuck = s.turn === 0 && s.winner < 0 && !moves(s).length;
      fit(g, s.turn ? S.rival : stuck ? S.stuck : s.from < 0 ? S.pick : S.go, W / 2, 540, 330, 16, '#f5e9cf');
    },
  };
});
