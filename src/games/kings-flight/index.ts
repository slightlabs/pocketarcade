import type { GameContext } from '../shared/contract';
import { box, createCampaign, disc, fit, stroke, W, type Hot, type Spec } from '../shared/campaign';
import { pickStrings } from '../shared/i18n';
import { ATT, corner, create, DEF, KING, play, starsFor, targets, think, throne, type State } from './logic';
import { STRINGS } from './strings';

interface View extends State {
  from: number;
  wait: number;
}
const X0 = 12;
const Y0 = 92;
const SIZE = W - 2 * X0;

export default (ctx: GameContext) => createCampaign<View>(ctx, (locale): Spec<View> => {
  const S = pickStrings(STRINGS, locale);
  const mine = (s: State, c: number) => s.b[c] !== 0 && (s.b[c] === KING ? DEF : s.b[c]) === s.you;
  return {
    id: 'kings-flight', title: 'King’s Flight', colors: ['#4a2f1d', '#1d120b', '#6b4426'], names: S.names, rules: S.rules,
    create: (level, attempt) => ({ ...create(level, attempt + 1), from: -1, wait: 0 }),
    head: (s) => (s.turn === s.you ? (s.you === DEF ? S.king : S.siege) : S.foe),
    result: (s) => (!s.winner ? null : s.winner === s.you ? { won: true, stars: starsFor(s), note: S.won(s.moves) } : { won: false, stars: 0, note: s.moves >= s.lv.limit ? S.time : s.you === DEF ? S.caught : S.fled }),
    tick(s, dt, api) {
      if (s.turn === s.you || s.winner) return;
      s.wait += dt;
      if (s.wait < 0.5) return;
      s.wait = 0;
      const before = s.b.reduce((a, p) => a + (p ? 1 : 0), 0);
      play(s, think(s, s.lv.depth, s.lv.slip));
      api.play(s.b.reduce((a, p) => a + (p ? 1 : 0), 0) < before ? 'hit' : 'move');
    },
    hots(s, api) {
      const u = SIZE / s.n;
      const can = s.from >= 0 && s.turn === s.you ? targets(s, s.from) : [];
      return Array.from(s.b, (p, c): Hot => ({
        id: `c${c}`, x: X0 + (c % s.n) * u, y: Y0 + Math.floor(c / s.n) * u, w: u, h: u,
        draw: (g, b) => {
          const x = b.x + u / 2;
          const y = b.y + u / 2;
          if (c === s.from) box(g, b.x + 2, b.y + 2, u - 4, u - 4, 4, 'rgba(253,224,71,0.45)');
          if (s.last && (c === s.last.from || c === s.last.to)) box(g, b.x + 2, b.y + 2, u - 4, u - 4, 4, 'rgba(255,255,255,0.13)');
          if (can.includes(c)) disc(g, x, y, u * 0.13, '#86efac');
          if (!p) return;
          disc(g, x, y + 1.5, u * 0.37, 'rgba(0,0,0,0.4)');
          disc(g, x, y, u * 0.36, p === ATT ? '#b91c1c' : p === KING ? '#facc15' : '#e7e5e4', p === ATT ? '#fecaca' : '#57534e', 1.5);
          // Shapes as well as colours: crossed swords, a shield bar, a crown.
          const k = u * 0.16;
          if (p === ATT) {
            stroke(g, '#fff', 2, x - k, y - k, x + k, y + k);
            stroke(g, '#fff', 2, x + k, y - k, x - k, y + k);
          } else if (p === KING) stroke(g, '#713f12', 2.5, x - k, y - k * 0.6, x - k, y + k, x + k, y + k, x + k, y - k * 0.6, x + k * 0.4, y + k * 0.2, x, y - k, x - k * 0.4, y + k * 0.2, x - k, y - k * 0.6);
          else stroke(g, '#57534e', 2.5, x, y - k, x, y + k);
        },
        on: () => {
          if (s.turn !== s.you) return;
          if (mine(s, c)) s.from = s.from === c ? -1 : c;
          else if (s.from >= 0) {
            if (play(s, { from: s.from, to: c })) {
              s.from = -1;
              api.play('move');
            } else api.say(S.cant);
          }
        },
      }));
    },
    draw(g, s) {
      const u = SIZE / s.n;
      fit(g, s.you === DEF ? S.goalK : S.goalS, W / 2, 66, 330, 15, '#fde68a');
      box(g, X0 - 5, Y0 - 5, SIZE + 10, SIZE + 10, 8, '#2b1a0f');
      for (let c = 0; c < s.n * s.n; c++) box(g, X0 + (c % s.n) * u + 1, Y0 + Math.floor(c / s.n) * u + 1, u - 2, u - 2, 3, corner(s.n, c) ? '#166534' : c === throne(s.n) ? '#7c5a1d' : (c + (s.n % 2 ? 0 : Math.floor(c / s.n))) % 2 ? '#a9825a' : '#b89068', corner(s.n, c) ? '#4ade80' : undefined, 2);
      fit(g, S.left(s.lv.limit - s.moves), W / 2, 462, 330, 16);
      const n = (k: number) => s.b.reduce((a, p) => a + (p === k ? 1 : 0), 0);
      disc(g, 112, 500, 11, '#b91c1c', '#fecaca');
      fit(g, `×${n(ATT)}`, 130, 501, 50, 16, '#fff', 'left');
      disc(g, 206, 500, 11, '#e7e5e4', '#57534e');
      fit(g, `×${n(DEF)}`, 224, 501, 50, 16, '#fff', 'left');
    },
  };
});
