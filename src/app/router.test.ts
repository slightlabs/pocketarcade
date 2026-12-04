import { describe, expect, it } from 'vitest';
import { href, parseHash } from './router';

describe('router', () => {
  it('parses routes', () => {
    expect(parseHash('')).toEqual({ name: 'home' });
    expect(parseHash('#/')).toEqual({ name: 'home' });
    expect(parseHash('#/play/snake')).toEqual({ name: 'play', gameId: 'snake' });
    expect(parseHash('#/play')).toEqual({ name: 'home' });
    expect(parseHash('#/settings')).toEqual({ name: 'settings' });
    expect(parseHash('#/about/install')).toEqual({ name: 'about', section: 'install' });
    expect(parseHash('#/unknown')).toEqual({ name: 'home' });
    expect(parseHash('#/daily/sudoku')).toEqual({ name: 'play', gameId: 'sudoku', daily: true });
    expect(parseHash('#/daily')).toEqual({ name: 'home' });
  });

  it('round-trips links', () => {
    expect(parseHash(href.play('brick-breaker'))).toEqual({ name: 'play', gameId: 'brick-breaker' });
  });
});
