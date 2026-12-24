import { describe, expect, it } from 'vitest';
import { wrapLines } from './wrap';

const wide = (s: string) => [...s].reduce((n, c) => n + (c > '\u2e80' ? 2 : 1), 0);

describe('wrapLines', () => {
  it('breaks English only at spaces', () => {
    expect(wrapLines('one two three', 7, wide)).toEqual(['one two', 'three']);
    expect(wrapLines('extraordinary word', 5, wide)).toEqual(['extraordinary', 'word']);
    expect(wrapLines('', 5, wide)).toEqual([]);
  });

  it('breaks Chinese between characters, keeping every character and the width', () => {
    const s = '拖动转动光束，点“灯塔”聚光。第 12 关有 3 艘船（黑暗中会漂流）！按 WASD 移动';
    for (let max = 8; max < 40; max++) {
      const lines = wrapLines(s, max, wide);
      expect(lines.join('').replace(/ /g, '')).toBe(s.replace(/ /g, ''));
      for (const l of lines) {
        expect(wide(l), l).toBeLessThanOrEqual(max);
        expect(l).not.toMatch(/^[，。！）”]|[（“]$/);
      }
    }
  });
});
