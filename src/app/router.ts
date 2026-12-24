import { useEffect, useState } from 'react';
import { currentId } from '../storage/renames';

/**
 * Minimal hash router. Hash URLs work on any static host (including
 * GitHub Pages sub-paths) and inside an installed PWA without server rewrites.
 */
export type Route =
  | { name: 'home' }
  | { name: 'play'; gameId: string; daily?: boolean; day?: string; shared?: string; challenge?: string }
  | { name: 'calendar' }
  | { name: 'settings' }
  | { name: 'feedback'; gameId?: string }
  | { name: 'about'; section?: string }
  | { name: 'licences' };

export function parseHash(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  // Links to a game that was renamed still work.
  if (parts[1] && ['play', 'daily', 'challenge', 'feedback'].includes(parts[0]!)) parts[1] = currentId(parts[1]);
  switch (parts[0]) {
    case 'play':
      if (!parts[1]) return { name: 'home' };
      return parts[2] ? { name: 'play', gameId: parts[1], shared: parts[2] } : { name: 'play', gameId: parts[1] };
    case 'daily':
      if (!parts[1]) return { name: 'calendar' };
      return parts[2] ? { name: 'play', gameId: parts[1], daily: true, day: parts[2] } : { name: 'play', gameId: parts[1], daily: true };
    case 'challenge':
      if (!parts[1]) return { name: 'home' };
      return parts[2] ? { name: 'play', gameId: parts[1], challenge: parts[2] } : { name: 'play', gameId: parts[1] };
    case 'settings':
      return { name: 'settings' };
    case 'feedback':
      return { name: 'feedback', gameId: parts[1] };
    case 'about':
      return { name: 'about', section: parts[1] };
    case 'licences':
      return { name: 'licences' };
    default:
      return { name: 'home' };
  }
}

export const href = {
  home: () => '#/',
  play: (id: string) => `#/play/${encodeURIComponent(id)}`,
  daily: (id: string, day?: string) => `#/daily/${encodeURIComponent(id)}${day ? `/${day}` : ''}`,
  calendar: () => '#/daily',
  settings: () => '#/settings',
  feedback: (gameId?: string) => (gameId ? `#/feedback/${encodeURIComponent(gameId)}` : '#/feedback'),
  licences: () => '#/licences',
  about: (section?: string) => (section ? `#/about/${section}` : '#/about'),
};

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parseHash(window.location.hash));
  useEffect(() => {
    const onChange = () => setRoute(parseHash(window.location.hash));
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}
