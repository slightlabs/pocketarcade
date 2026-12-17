/**
 * Links that start a bug report or suggestion with the dull details filled in.
 * Nothing is sent from here: each link opens a GitHub form or an email draft
 * that the player reads, edits and sends themselves.
 */
export type FeedbackKind = 'bug' | 'improve' | 'request';

export const FEEDBACK_KINDS: readonly FeedbackKind[] = ['bug', 'improve', 'request'];

export interface FeedbackContext {
  /** Game title, or '' when it isn't about one game. */
  game: string;
  version: string;
  device: string;
}

/** Files in .github/ISSUE_TEMPLATE. Query parameters below match the field ids in them. */
const TEMPLATES: Record<FeedbackKind, string> = {
  bug: 'bug_report.yml',
  improve: 'improve_game.yml',
  request: 'game_request.yml',
};

/** The details worth sending for each kind; a new game idea needs none. */
function details(kind: FeedbackKind, { game, version, device }: FeedbackContext): [string, string][] {
  const all: [string, string][] =
    kind === 'bug' ? [['game', game], ['version', version], ['device', device]] : kind === 'improve' ? [['game', game]] : [];
  return all.filter(([, value]) => value);
}

export function issueUrl(repo: string, kind: FeedbackKind, ctx: FeedbackContext): string {
  const params = new URLSearchParams([['template', TEMPLATES[kind]], ...details(kind, ctx)]);
  return `${repo}/issues/new?${params}`;
}

/** `prompt` is the line shown at the top of the draft, asking for what we need. */
export function mailUrl(address: string, kind: FeedbackKind, ctx: FeedbackContext, subject: string, prompt: string): string {
  const lines = details(kind, ctx).map(([key, value]) => `${key}: ${value}`);
  const body = [prompt, '', '', '', ...lines].join('\r\n');
  const about = kind !== 'request' && ctx.game ? `${subject}: ${ctx.game}` : subject;
  // Not URLSearchParams: mail apps show its "+" for a space literally.
  return `mailto:${address}?subject=${encodeURIComponent(about)}&body=${encodeURIComponent(body)}`;
}

export interface DeviceFacts {
  userAgent: string;
  touchPoints: number;
  width: number;
  height: number;
  installed: boolean;
  language: string;
}

/**
 * A short, readable summary, e.g. "Chrome 142 on Android, 412×915, installed app, en".
 * No OS version: browsers now freeze it in the user agent, so it would mislead.
 */
export function describeDevice({ userAgent: ua, touchPoints, width, height, installed, language }: DeviceFacts): string {
  const os = /Android/.test(ua)
    ? 'Android'
    : /iPhone|iPod/.test(ua)
      ? 'iPhone'
      : /iPad/.test(ua) || (/Macintosh/.test(ua) && touchPoints > 1) // iPads claim to be Macs
        ? 'iPad'
        : /Macintosh/.test(ua)
          ? 'macOS'
          : /Windows/.test(ua)
            ? 'Windows'
            : /CrOS/.test(ua)
              ? 'ChromeOS'
              : /Linux/.test(ua)
                ? 'Linux'
                : '';
  // Most specific first: nearly every browser also claims to be Chrome or Safari.
  const browsers: [string, RegExp][] = [
    ['Edge', /Edg(?:A|iOS)?\/(\d+)/],
    ['Samsung Internet', /SamsungBrowser\/(\d+)/],
    ['Opera', /OPR\/(\d+)/],
    ['Firefox', /(?:Firefox|FxiOS)\/(\d+)/],
    ['Chrome', /(?:Chrome|CriOS)\/(\d+)/],
    ['Safari', /Version\/(\d+).*Safari/],
  ];
  const found = browsers.flatMap(([name, re]) => (re.test(ua) ? [`${name} ${re.exec(ua)![1]}`] : []))[0];
  const system = [found ?? 'Unknown browser', os].filter(Boolean).join(' on ');
  return [system, `${width}×${height}`, ...(installed ? ['installed app'] : []), language].join(', ');
}
