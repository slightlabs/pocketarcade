import scowl from './scowl.txt?raw';
import app from '../../../LICENSE?raw';
import react from '../../../node_modules/react/LICENSE?raw';
import reactDom from '../../../node_modules/react-dom/LICENSE?raw';
import scheduler from '../../../node_modules/scheduler/LICENSE?raw';
import vite from './vite.txt?raw';
import rolldown from '../../../node_modules/rolldown/LICENSE?raw';
import pwa from '../../../node_modules/vite-plugin-pwa/LICENSE?raw';
import workbox from '../../../node_modules/workbox-window/LICENSE?raw';

/**
 * Licences of everything that ends up in the built site, read from the installed
 * packages so they always match. Add an entry when a new dependency is shipped.
 */
export const LICENCES: { name: string; text: string }[] = [
  { name: 'PocketArcade', text: app },
  { name: 'React', text: react },
  { name: 'React DOM', text: reactDom },
  { name: 'Scheduler (React)', text: scheduler },
  { name: 'Workbox', text: workbox },
  { name: 'vite-plugin-pwa', text: pwa },
  // A copy of Vite's own licence: the rest of its long file covers build tools that are not in the site.
  { name: 'Vite', text: vite },
  { name: 'Rolldown', text: rolldown },
  { name: 'SCOWL (English word lists)', text: scowl },
];
