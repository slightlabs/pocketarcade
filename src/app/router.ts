import { useEffect, useState } from 'react';

/**
 * Minimal hash router. Hash URLs work on any static host (including
 * GitHub Pages sub-paths) and inside an installed PWA without server rewrites.
 */
export type Route =
  | { name: 'home' }
  | { name: 'play'; gameId: string; daily?: boolean }
  | { name: 'settings' }
  | { name: 'about'; section?: string };

export function parseHash(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  switch (parts[0]) {
    case 'play':
      return parts[1] ? { name: 'play', gameId: parts[1] } : { name: 'home' };
    case 'daily':
      return parts[1] ? { name: 'play', gameId: parts[1], daily: true } : { name: 'home' };
    case 'settings':
      return { name: 'settings' };
    case 'about':
      return { name: 'about', section: parts[1] };
    default:
      return { name: 'home' };
  }
}

export const href = {
  home: () => '#/',
  play: (id: string) => `#/play/${encodeURIComponent(id)}`,
  daily: (id: string) => `#/daily/${encodeURIComponent(id)}`,
  settings: () => '#/settings',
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
