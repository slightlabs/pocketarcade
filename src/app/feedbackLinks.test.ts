import { describe, expect, it } from 'vitest';
import { describeDevice, FEEDBACK_KINDS, issueUrl, mailUrl } from './feedbackLinks';

const templates = import.meta.glob<string>('../../.github/ISSUE_TEMPLATE/*.yml', { eager: true, query: '?raw', import: 'default' });
const repo = 'https://github.com/o/r';
const ctx = { game: 'Paddles & Co', version: '1.2.3', device: 'Chrome 142 on Android, 412×915, en' };
const facts = { touchPoints: 0, width: 412, height: 915, installed: false, language: 'en' };

describe('feedback links', () => {
  it('fills in the bug form', () => {
    const url = new URL(issueUrl(repo, 'bug', ctx));
    expect(url.pathname).toBe('/o/r/issues/new');
    expect(Object.fromEntries(url.searchParams)).toEqual({ template: 'bug_report.yml', ...ctx });
  });

  it('only sends what each form needs, and skips a missing game', () => {
    expect([...new URL(issueUrl(repo, 'improve', ctx)).searchParams.keys()]).toEqual(['template', 'game']);
    expect([...new URL(issueUrl(repo, 'request', ctx)).searchParams.keys()]).toEqual(['template']);
    expect(new URL(issueUrl(repo, 'bug', { ...ctx, game: '' })).searchParams.has('game')).toBe(false);
  });

  it('points at templates that exist and have every field it fills in', () => {
    for (const kind of FEEDBACK_KINDS) {
      const params = new URL(issueUrl(repo, kind, ctx)).searchParams;
      const yml = templates[`../../.github/ISSUE_TEMPLATE/${params.get('template')}`];
      for (const id of params.keys()) if (id !== 'template') expect(yml, `${kind}: ${id}`).toMatch(new RegExp(`^ +id: ${id}$`, 'm'));
    }
  });

  it('writes an email draft', () => {
    const url = mailUrl('a@b.c', 'bug', ctx, 'Bug', 'What happened?');
    expect(url).not.toContain('+');
    const parsed = new URL(url);
    expect(parsed.pathname).toBe('a@b.c');
    expect(parsed.searchParams.get('subject')).toBe('Bug: Paddles & Co');
    expect(parsed.searchParams.get('body')).toContain('What happened?\r\n');
    expect(parsed.searchParams.get('body')).toContain('version: 1.2.3');
  });
});

describe('describeDevice', () => {
  const cases: [string, string, number][] = [
    ['Chrome 142 on Android', 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Mobile Safari/537.36', 5],
    ['Edge 142 on Windows', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36 Edg/142.0.0.0', 0],
    ['Safari 26 on iPhone', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1', 5],
    ['Safari 26 on iPad', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15', 5],
    ['Firefox 145 on Linux', 'Mozilla/5.0 (X11; Linux x86_64; rv:145.0) Gecko/20100101 Firefox/145.0', 0],
    ['Unknown browser', 'something else', 0],
  ];
  it.each(cases)('%s', (expected, userAgent, touchPoints) => {
    expect(describeDevice({ ...facts, userAgent, touchPoints })).toBe(`${expected}, 412×915, en`);
  });

  it('notes the installed app', () => {
    expect(describeDevice({ ...facts, userAgent: '', installed: true })).toContain('installed app');
  });
});
