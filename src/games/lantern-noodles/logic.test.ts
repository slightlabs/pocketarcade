import { describe, expect, it } from 'vitest';
import { addBroth, addTop, afterSummary, arrive, BURN_AFTER, buy, cookTime, createStall, DAY_LEN, goalFor, menu, nextDay, pourTea, priceOf, select, serve, step, tapBurner, tapSteamer, trash, type Stall } from './logic';

const run = (s: Stall, secs: number) => {
  const ev = [];
  for (let t = 0; t < secs; t += 0.05) ev.push(...step(s, 0.05));
  return ev;
};
const cookNoodles = (s: Stall, i = 0) => {
  tapBurner(s, i);
  s.burners[i]!.t = 0.01;
  step(s, 0.05);
  return tapBurner(s, i);
};

describe('Lantern Noodles', () => {
  it('the menu grows night by night', () => {
    expect(menu(0)).toEqual({ broths: ['miso'], tops: [], tea: false, dumpling: false });
    const late = menu(20);
    expect(late.broths).toHaveLength(3);
    expect(late.tops).toHaveLength(4);
    expect(late.tea && late.dumpling).toBe(true);
  });

  it('noodles cook, then burn if left too long', () => {
    const s = createStall(1, 'normal');
    s.customers = [];
    s.nextArrive = 999;
    tapBurner(s, 0);
    expect(s.burners[0]!.state).toBe('cook');
    run(s, cookTime(s) + 0.1);
    expect(s.burners[0]!.state).toBe('done');
    run(s, BURN_AFTER + 0.1);
    expect(s.burners[0]!.state).toBe('burnt');
    tapBurner(s, 0);
    expect(s.burners[0]!.state).toBe('idle');
  });

  it('cooked noodles go into a bowl; broth and toppings follow', () => {
    const s = createStall(1, 'normal');
    s.day = 10;
    cookNoodles(s);
    expect(s.bowls[0]!.noodles).toBe(true);
    addBroth(s, 'spicy');
    addTop(s, 'egg');
    addTop(s, 'egg');
    expect(s.bowls[0]).toEqual({ noodles: true, broth: 'spicy', tops: ['egg'] });
  });

  it('serving the right bowl pays with a tip; the wrong one is refused', () => {
    const s = createStall(1, 'normal');
    s.customers = [];
    s.nextArrive = 999;
    const c = arrive(s)!;
    c.wants = [{ k: 'bowl', broth: 'miso', tops: [] }];
    c.got = [false];
    // Wrong: no noodles.
    addBroth(s, 'miso');
    select(s, 'bowl', 0);
    expect(serve(s, c.seat).some((e) => e.t === 'wrong')).toBe(true);
    trash(s);
    cookNoodles(s);
    addBroth(s, 'miso');
    select(s, 'bowl', 0);
    const ev = serve(s, c.seat);
    const pay = ev.find((e) => e.t === 'pay');
    expect(pay).toBeTruthy();
    expect(s.coins).toBeGreaterThan(priceOf(c.wants[0]!));
  });

  it('sides come from the steamer and teapot, onto the tray', () => {
    const s = createStall(1, 'normal');
    s.day = 9;
    nextDay(Object.assign(s, { phase: 'shop' as const }));
    pourTea(s);
    tapSteamer(s, 0);
    s.steamers[0]!.t = 0.01;
    step(s, 0.05);
    tapSteamer(s, 0);
    expect(s.tray).toEqual(['tea', 'dumpling']);
  });

  it('impatient customers walk out', () => {
    const s = createStall(1, 'normal');
    s.customers = [];
    s.nextArrive = 999;
    const c = arrive(s)!;
    c.patience = 0.1;
    const ev = run(s, 0.3);
    expect(ev.some((e) => e.t === 'angry')).toBe(true);
    expect(s.lost).toBe(1);
  });

  it('the night ends after closing; a missed goal repeats it a little easier', () => {
    const s = createStall(1, 'normal');
    s.t = DAY_LEN;
    s.customers = [];
    step(s, 0.05);
    expect(s.phase).toBe('summary');
    expect(s.passed).toBe(false);
    const g = goalFor(s);
    afterSummary(s);
    expect(s.phase).toBe('day');
    expect(goalFor(s)).toBeLessThan(g);
  });

  it('a good night leads to the shop, where upgrades cost coins', () => {
    const s = createStall(1, 'normal');
    s.earned = 999;
    s.t = DAY_LEN;
    s.customers = [];
    step(s, 0.05);
    afterSummary(s);
    expect(s.phase).toBe('shop');
    s.coins = 1000;
    expect(buy(s, 'burner')).toBe(true);
    expect(buy(s, 'burner')).toBe(false);
    nextDay(s);
    expect(s.day).toBe(1);
    expect(s.burners).toHaveLength(3);
  });

  it('harder settings set bigger goals', () => {
    expect(goalFor(createStall(1, 'hard'))).toBeGreaterThan(goalFor(createStall(1, 'easy')));
  });
});
