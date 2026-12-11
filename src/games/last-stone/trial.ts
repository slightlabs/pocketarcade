import type { IqSpec, Trial, TrialEnv, Verdict } from '../shared/iq/engine';
import { W } from '../shared/iq/ui';
import { pickStrings } from '../shared/i18n';
import { allowed, makeGame, play, reply, winning, winningMove, type Move } from './logic';
import { STRINGS } from './strings';

const TONES = ['#cbd5e1', '#a8a29e', '#94a3b8', '#b8b09c'];

function make(env: TrialEnv): Trial {
  const S = pickStrings(STRINGS, env.locale);
  const { piles: start, rule } = makeGame(env.rng, env.level);
  let piles = [...start];
  let sel: Move | null = null;
  let theirs: Move | null = null;
  let think = 0;
  let note = '';
  let verdict: Verdict | null = null;
  /** Positions at each of your turns, for taking a move back. */
  const past: number[][] = [];
  let blink = 0;

  const gone = () => piles.every((n) => n === 0);
  const end = (youTookLast: boolean) => {
    const won = youTookLast !== rule.lastLoses;
    verdict = { stars: won ? 3 : 0, why: (won ? S.won : S.lost) + S.idea(rule) };
  };
  const pickStone = (pile: number, j: number) => {
    if (think) return;
    const take = piles[pile]! - j;
    note = '';
    if (sel?.pile === pile && sel.take === take) sel = null;
    else if (allowed(rule, piles[pile]!, take)) sel = { pile, take };
    else {
      sel = null;
      note = S.bad;
    }
    env.beep(400 + take * 30, 30);
  };
  const take = () => {
    if (!sel || think) return;
    past.push(piles);
    piles = play(piles, sel);
    sel = null;
    note = '';
    env.beep(260, 90);
    if (gone()) end(true);
    else think = 1.5;
  };

  return {
    update(dt) {
      blink += dt;
      if (!think || verdict) return;
      think = Math.max(0, think - dt);
      if (think < 0.8 && !theirs) theirs = reply(piles, rule, env.rng);
      if (think === 0) {
        piles = play(piles, theirs!);
        theirs = null;
        env.beep(200, 90);
        if (gone()) end(false);
      }
    },
    render(ui) {
      const { g } = ui;
      ui.text(S.rule(rule), 12, 62, 13, '#d9f99d', 'left');
      ui.text(S.goal(rule.lastLoses), W - 12, 62, 13, rule.lastLoses ? '#fca5a5' : '#fde68a', 'right');
      // Old Moss, the stone golem.
      const my = 118 + (env.reducedMotion ? 0 : Math.sin(blink * 1.6) * 2);
      ui.box(W / 2 - 42, my - 34, 84, 72, 26, '#57705a');
      ui.box(W / 2 - 34, my - 42, 68, 18, 9, '#84cc16');
      for (const s of [-1, 1]) {
        g.fillStyle = '#fef9c3';
        g.beginPath();
        g.ellipse(W / 2 + s * 18, my - 4, 9, blink % 4 < 0.15 ? 1 : 9, 0, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#1a2e05';
        g.beginPath();
        g.arc(W / 2 + s * 18 + (think ? Math.sin(blink * 3) * 3 : 0), my - 1, 4, 0, Math.PI * 2);
        g.fill();
      }
      g.strokeStyle = '#1a2e05';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(W / 2 - 12, my + 20);
      g.lineTo(W / 2 + 12, my + 20);
      g.stroke();
      ui.text(note || (think ? S.they : S.you), W / 2, 174, 13, note ? '#fca5a5' : '#ecfccb');

      const n = piles.length;
      const h = 336 / n;
      piles.forEach((size, p) => {
        const y = 188 + p * h;
        ui.box(10, y, W - 20, h - 6, 16, 'rgba(0,0,0,0.25)');
        ui.text(String(size), 30, y + (h - 6) / 2, 20, '#bef264');
        const rows = Math.max(1, Math.ceil(start[p]! / 8));
        const rh = Math.min(46, (h - 14) / rows);
        const top = y + (h - 6 - rh * rows) / 2;
        for (let j = 0; j < size; j++) {
          const x = 66 + (j % 8) * 37;
          const cy = top + rh * (Math.floor(j / 8) + 0.5);
          const mine = sel?.pile === p && j >= size - sel.take;
          const his = theirs?.pile === p && j >= size - theirs.take;
          g.fillStyle = mine ? '#a3e635' : his ? '#f87171' : TONES[(j * 7 + p) % 4]!;
          g.beginPath();
          g.ellipse(x, cy - (mine ? 4 : 0), 15, Math.min(15, rh * 0.42), ((j * 37) % 7) / 10 - 0.3, 0, Math.PI * 2);
          g.fill();
          g.strokeStyle = 'rgba(0,0,0,0.4)';
          g.lineWidth = 1.5;
          g.stroke();
          g.fillStyle = 'rgba(255,255,255,0.35)';
          g.beginPath();
          g.ellipse(x - 4, cy - 5 - (mine ? 4 : 0), 5, 2.5, -0.4, 0, Math.PI * 2);
          g.fill();
          ui.hot(x - 18, cy - rh / 2, 37, rh, () => pickStone(p, j), { off: !!think });
        }
      });
      ui.btn(60, 530, W - 120, 50, S.take(sel?.take ?? 0), take, { off: !sel || !!think, fill: sel ? '#84cc16' : undefined, ink: sel ? '#1a2e05' : '#fff', size: 17 });
    },
    hint() {
      if (think) return false;
      if (winning(piles, rule)) {
        sel = winningMove(piles, rule);
        return true;
      }
      // Already lost: go back to the last position that could be won.
      while (past.length) {
        piles = past.pop()!;
        if (winning(piles, rule)) break;
      }
      sel = null;
      note = S.back;
      return true;
    },
    result: () => verdict,
  };
}

export const spec: IqSpec = {
  id: 'last-stone',
  theme: { bg: '#14261a', panel: '#24452e', accent: '#a3e635', ink: '#ecfccb' },
  words: (l) => pickStrings(STRINGS, l),
  fresh: true,
  make,
  backdrop(g) {
    const s = g.createRadialGradient(180, 120, 20, 180, 200, 420);
    s.addColorStop(0, '#24492f');
    s.addColorStop(1, '#0f1c13');
    g.fillStyle = s;
    g.fillRect(0, 0, W, 640);
  },
};
