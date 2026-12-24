import type { InputAction } from '../contract';
import { pickStrings } from '../i18n';
import type { Trial, TrialEnv, Verdict } from './engine';
import { W, type Ui } from './ui';

/** For the children's games: a level is a few short tasks, and slips only ever cost stars. */
export interface Task {
  /** Draw between y = 74 and y = 548 and register tappable areas. */
  render(ui: Ui): void;
  input?(a: InputAction): boolean;
  update?(dt: number): void;
  hint?(): boolean;
  restart?(): void;
}
/** Tell the frame how a try went; `say` replaces the usual kind word. Right, but not the best way, is a slip too. */
export type Mark = (ok: boolean, say?: string, slip?: boolean) => void;

const en = {
  yes: ['Yes!', 'Great!', 'You did it!', 'Super!', 'That’s it!'],
  no: ['Not quite. Try again!', 'Nearly! Have another go.', 'Good try. Look again.'],
  why: (slips: number): string => (slips === 0 ? 'No slips at all. Fantastic!' : slips === 1 ? 'Just one slip. Great work!' : 'You kept going until it was right. Well done!'),
};
const es: typeof en = {
  yes: ['¡Sí!', '¡Genial!', '¡Lo lograste!', '¡Súper!', '¡Eso es!'],
  no: ['Casi. ¡Prueba otra vez!', '¡Por poco! Otra vez.', 'Buen intento. Mira bien.'],
  why: (slips) => (slips === 0 ? 'Ni un solo fallo. ¡Fantástico!' : slips === 1 ? 'Solo un fallo. ¡Muy bien!' : 'Seguiste hasta lograrlo. ¡Bien hecho!'),
};
const zh: typeof en = {
  yes: ['对了！', '真棒！', '你做到了！', '太厉害了！', '就是这样！'],
  no: ['不太对，再试一次！', '差一点！再来一次。', '想得不错，再看看。'],
  why: (slips) => (slips === 0 ? '一次都没错，太棒了！' : slips === 1 ? '只错了一次，真厉害！' : '你一直坚持到做对，好样的！'),
};
const STRINGS = { en, es, zh };

/** Everyone who finishes gets a star. */
export const starsFor = (slips: number) => (slips === 0 ? 3 : slips <= 2 ? 2 : 1);

export function tasks(env: TrialEnv, count: number, make: (i: number, mark: Mark) => Task): Trial {
  const S = pickStrings(STRINGS, env.locale);
  let at = 0;
  let slips = 0;
  /** What to say, and for how long. */
  let word = { text: '', ok: true, t: 0 };
  /** Waiting to move on after a right answer. */
  let cheering = false;
  let verdict: Verdict | null = null;
  const mark: Mark = (ok, say, slip = !ok) => {
    if (cheering || verdict) return;
    const list = ok ? S.yes : S.no;
    word = { text: say ?? list[(at + slips) % list.length]!, ok, t: ok ? (say ? 1.8 : 1.1) : 2.6 };
    if (slip) slips++;
    if (ok) {
      cheering = true;
      env.beep(660, 90);
      setTimeout(() => env.beep(880, 140), 100);
    } else {
      env.beep(220, 160);
    }
  };
  let task = make(0, mark);
  const onward = () => {
    cheering = false;
    at++;
    if (at >= count) verdict = { stars: starsFor(slips), why: S.why(slips) };
    else task = make(at, mark);
  };
  const trial: Trial = {
    input: (a) => !cheering && !!task.input?.(a),
    update(dt) {
      if (verdict) return;
      task.update?.(dt);
      if (word.t <= 0) return;
      word.t -= dt;
      if (word.t <= 0 && cheering) onward();
    },
    render(ui) {
      task.render(ui);
      if (cheering || verdict) ui.cover();
      for (let i = 0; i < count; i++) {
        const x = W / 2 + (i - (count - 1) / 2) * 22;
        ui.g.fillStyle = i < at || (cheering && i === at) ? '#facc15' : i === at ? '#fff' : 'rgba(255,255,255,0.35)';
        ui.g.beginPath();
        ui.g.arc(x, 60, i === at ? 8 : 6, 0, Math.PI * 2);
        ui.g.fill();
      }
      if (word.t > 0) {
        ui.box(30, 548, W - 60, 36, 18, word.ok ? '#16a34a' : '#b45309');
        ui.text(word.text, W / 2, 566, 16, '#fff', 'center', W - 80, 800);
      }
    },
    hint: () => !cheering && !!task.hint?.(),
    result: () => verdict,
  };
  if (task.restart) trial.restart = () => void (cheering || task.restart?.());
  return trial;
}
