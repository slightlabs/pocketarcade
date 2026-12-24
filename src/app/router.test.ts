import { describe, expect, it } from 'vitest';
import { href, parseHash } from './router';

describe('router', () => {
  it('parses routes', () => {
    expect(parseHash('')).toEqual({ name: 'home' });
    expect(parseHash('#/')).toEqual({ name: 'home' });
    expect(parseHash('#/play/snake')).toEqual({ name: 'play', gameId: 'snake' });
    expect(parseHash('#/play')).toEqual({ name: 'home' });
    expect(parseHash('#/play/beetle-code/1Ab-_')).toEqual({ name: 'play', gameId: 'beetle-code', shared: '1Ab-_' });
    expect(parseHash('#/challenge/number-forge/1z-bo-easy')).toEqual({ name: 'play', gameId: 'number-forge', challenge: '1z-bo-easy' });
    expect(parseHash('#/challenge/number-forge')).toEqual({ name: 'play', gameId: 'number-forge' });
    expect(parseHash('#/challenge')).toEqual({ name: 'home' });
    expect(parseHash('#/settings')).toEqual({ name: 'settings' });
    expect(parseHash('#/about/install')).toEqual({ name: 'about', section: 'install' });
    expect(parseHash('#/unknown')).toEqual({ name: 'home' });
    expect(parseHash('#/daily/sudoku')).toEqual({ name: 'play', gameId: 'sudoku', daily: true });
    expect(parseHash('#/daily')).toEqual({ name: 'calendar' });
    expect(parseHash('#/daily/sudoku/2026-12-01')).toEqual({ name: 'play', gameId: 'sudoku', daily: true, day: '2026-12-01' });
    expect(parseHash(href.daily('mahjong', '2026-11-30'))).toEqual({ name: 'play', gameId: 'mahjong', daily: true, day: '2026-11-30' });
  });

  it('follows renamed games from old links', () => {
    expect(parseHash('#/play/pong')).toEqual({ name: 'play', gameId: 'paddle-tour' });
    expect(parseHash('#/feedback/pong')).toEqual({ name: 'feedback', gameId: 'paddle-tour' });
  });

  it('round-trips links', () => {
    expect(parseHash(href.licences())).toEqual({ name: 'licences' });
    expect(parseHash(href.feedback())).toEqual({ name: 'feedback' });
    expect(parseHash(href.feedback('snake'))).toEqual({ name: 'feedback', gameId: 'snake' });
    expect(parseHash(href.play('brick-breaker'))).toEqual({ name: 'play', gameId: 'brick-breaker' });
  });
});
