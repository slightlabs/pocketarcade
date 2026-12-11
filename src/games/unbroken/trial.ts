import type { IqSpec, Trial, TrialEnv, Verdict } from '../shared/iq/engine';
import { W } from '../shared/iq/ui';
import { pickStrings } from '../shared/i18n';
import { drawn, finished, lineFor, makePuzzle, starsFor } from './logic';
import { STRINGS } from './strings';

function make(env: TrialEnv): Trial {
  const S = pickStrings(STRINGS, env.locale);
  const p = makePuzzle(env.rng, env.level);
  let path: number[] = [];
  let lifts = 0;
  /** The last thing done was stepping back, so more of it is the same lift. */
  let lifting = false;
  let held = false;
  let verdict: Verdict | null = null;

  const step = Math.min(300 / (p.cols - 1), 380 / (p.rows - 1), 110);
  const x0 = W / 2 - ((p.cols - 1) * step) / 2;
  const y0 = 300 - ((p.rows - 1) * step) / 2;
  const at = (d: number): [number, number] => [x0 + (d % p.cols) * step, y0 + Math.floor(d / p.cols) * step];
  const dots = [...new Set(p.edges.flatMap((e) => [e.a, e.b]))];
  const used = () => drawn(p, path)!;
  const here = () => path[path.length - 1];
  const open = () => {
    const u = used();
    return dots.filter((d) => lineFor(p, u, here()!, d) >= 0);
  };

  const go = (d: number): boolean => {
    if (verdict) return false;
    if (!path.length) {
      path = [d];
      env.beep(400, 40);
      return true;
    }
    if (lineFor(p, used(), here()!, d) < 0) {
      // Nothing drawn yet: start somewhere else.
      if (path.length === 1) path = [d];
      return false;
    }
    path.push(d);
    lifting = false;
    env.beep(380 + Math.min(500, path.length * 18), 40);
    if (finished(p, path)) verdict = { stars: starsFor(lifts), why: S.why(lifts) };
    return true;
  };
  const back = () => {
    if (path.length < 2 || verdict) return;
    path.pop();
    if (!lifting) lifts++;
    lifting = true;
    env.beep(260, 40);
  };
  const near = (x: number, y: number, r: number) => dots.find((d) => Math.hypot(at(d)[0] - x, at(d)[1] - y) < r);

  return {
    input(a) {
      if (a.type !== 'pointer') return false;
      if (a.phase === 'up') held = false;
      const d = near(a.x, a.y, a.phase === 'down' ? 28 : 22);
      if (a.phase === 'down') {
        if (d === undefined) return false;
        held = true;
        if (d !== here()) go(d);
        return true;
      }
      if (a.phase === 'move' && held && d !== undefined && d !== here()) return lineFor(p, used(), here()!, d) >= 0 && go(d);
      return false;
    },
    render(ui) {
      const { g } = ui;
      const u = used();
      const left = p.edges.reduce((n, e, i) => n + e.times - u[i]!, 0);
      const ways = path.length ? open() : [];
      ui.text(S.lifts(lifts), W - 12, 62, 13, lifts ? '#fca5a5' : '#bae6fd', 'right');
      ui.text(S.lines(left), 12, 62, 13, '#bae6fd', 'left');
      g.lineCap = 'round';
      p.edges.forEach((e, i) => {
        const [ax, ay] = at(e.a);
        const [bx, by] = at(e.b);
        const len = Math.hypot(bx - ax, by - ay);
        const nx = -(by - ay) / len;
        const ny = (bx - ax) / len;
        for (let k = 0; k < e.times; k++) {
          const off = e.times === 2 ? (k ? 5 : -5) : 0;
          const inked = k < u[i]!;
          g.strokeStyle = inked ? '#fde047' : '#38a3d6';
          g.lineWidth = e.times === 2 ? 6 : 8;
          g.beginPath();
          g.moveTo(ax + nx * off, ay + ny * off);
          g.lineTo(bx + nx * off, by + ny * off);
          g.stroke();
        }
        if (e.oneWay) {
          const ux = (bx - ax) / len;
          const uy = (by - ay) / len;
          const mx = (ax + bx) / 2;
          const my = (ay + by) / 2;
          g.fillStyle = u[i] ? '#fde047' : '#e0f2fe';
          g.beginPath();
          g.moveTo(mx + ux * 13, my + uy * 13);
          g.lineTo(mx - ux * 9 + nx * 11, my - uy * 9 + ny * 11);
          g.lineTo(mx - ux * 9 - nx * 11, my - uy * 9 - ny * 11);
          g.fill();
        }
      });
      for (const d of dots) {
        const [x, y] = at(d);
        const now = d === here();
        g.fillStyle = now ? '#fff' : ways.includes(d) ? '#fef9c3' : '#7dd3fc';
        g.beginPath();
        g.arc(x, y, now ? 15 : 11, 0, Math.PI * 2);
        g.fill();
        if (now) {
          g.fillStyle = '#eab308';
          g.beginPath();
          g.arc(x, y, 9, 0, Math.PI * 2);
          g.fill();
        }
        ui.hot(x - 22, y - 22, 44, 44, () => go(d));
      }
      const stuck = path.length > 1 && !ways.length && left > 0;
      ui.text(!path.length ? S.start : stuck ? S.stuck : '', W / 2, 518, 15, stuck ? '#fca5a5' : '#fef9c3', 'center', undefined, 800);
      ui.btn(90, 536, W - 180, 44, S.undo, back, { off: path.length < 2, fill: stuck ? '#fde047' : undefined, ink: stuck ? '#0c4a6e' : '#fff' });
    },
    restart() {
      if (path.length > 1) lifts++;
      path = [];
      lifting = false;
    },
    hint() {
      if (verdict) return false;
      let k = 0;
      while (k < path.length && path[k] === p.answer[k]) k++;
      path = p.answer.slice(0, Math.max(2, k + 1));
      lifting = false;
      env.beep(600, 60);
      if (finished(p, path)) verdict = { stars: starsFor(lifts), why: S.why(lifts) };
      return true;
    },
    result: () => verdict,
  };
}

export const spec: IqSpec = {
  id: 'unbroken',
  theme: { bg: '#0c3b57', panel: '#0c4a6e', accent: '#fde047', ink: '#e0f2fe' },
  words: (l) => pickStrings(STRINGS, l),
  make,
};
