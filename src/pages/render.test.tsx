import { describe, expect, it } from 'vitest';
import { CATEGORIES, games } from '../registry';
import { renderSite, summary } from './render';

const site = 'https://example.com/arcade/';
const files = renderSite({ site, base: '/arcade/' });
const html = Object.entries(files).filter(([path]) => path.endsWith('.html'));
const moved = html.filter(([, text]) => text.includes('http-equiv="refresh"'));
const pages = html.filter((page) => !moved.includes(page));
const images = Object.keys(import.meta.glob('../../public/{shots,og}/*.jpg'));

describe('static pages', () => {
  it('has an index, every group and every game in every language', () => {
    expect(pages).toHaveLength(3 * (1 + CATEGORIES.length + games.length));
    expect(files['sitemap.xml']!.match(/<loc>/g)).toHaveLength(pages.length + 1);
    expect(files['robots.txt']).toContain(`Sitemap: ${site}sitemap.xml`);
  });

  it('sends old addresses of renamed games to the new page', () => {
    expect(moved.map(([path]) => path)).toEqual(['games/pong/index.html', 'es/games/pong/index.html', 'zh/games/pong/index.html']);
    for (const [path, text] of moved) {
      const to = path.replace('pong', 'paddle-tour');
      expect(text).toContain(`url=/arcade/${to.replace('index.html', '')}"`);
      expect(files[to]).toBeDefined();
      expect(files['sitemap.xml']).not.toContain(path.replace('index.html', ''));
    }
  });

  it('gives every page its own title, description and canonical link', () => {
    const titles = new Set<string>();
    for (const [path, html] of pages) {
      const lang = path.startsWith('es/') ? 'es' : path.startsWith('zh/') ? 'zh-Hans' : 'en';
      expect(html, path).toContain(`<html lang="${lang}">`);
      expect(html, path).toContain(`<link rel="canonical" href="${site}${path.replace('index.html', '')}"/>`);
      titles.add(lang + /<title>(.+?)<\/title>/.exec(html)![1]);
      const description = /<meta name="description" content="(.+?)"/.exec(html)![1]!;
      expect(description.length, path).toBeGreaterThan(lang === 'zh-Hans' ? 20 : 50);
    }
    expect(titles.size).toBe(pages.length);
  });

  it('only links to pages that exist', () => {
    for (const [path, html] of pages)
      for (const [, href] of html.matchAll(/href="\/arcade\/((?:(?:es|zh)\/)?(?:games|collections)\/[^"#]*)"/g))
        expect(files[`${href}index.html`], `${path} → ${href}`).toBeDefined();
  });

  it('has a screenshot and a link preview for every game (npm run media -- --pages)', () => {
    for (const g of games)
      for (const kind of ['shots', 'og']) expect(images).toContain(`../../public/${kind}/${g.id}.jpg`);
  });

  it('cuts descriptions between sentences, or words when the first is too long', () => {
    expect(summary('One two. Three is longer.', 12)).toBe('One two.');
    expect(summary('A very long sentence indeed', 12)).toBe('A very…');
    expect(summary('Hi. A very long sentence indeed', 16)).toBe('Hi. A very…');
    expect(summary('Short.', 155)).toBe('Short.');
    expect(summary('一二三四。五六七八九十。', 8)).toBe('一二三四。');
  });
});
