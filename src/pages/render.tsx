import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { en as appEn } from '../app/i18n/en';
import { games as esGames, strings as appEs } from '../app/i18n/es.pack';
import { games as zhGames, strings as appZh } from '../app/i18n/zh.pack';
import { addMetaText, CATEGORIES, games, inCategory, localized } from '../registry';
import { previews } from '../registry/previews.pack';
import type { Category, GameMeta } from '../registry/kit';
import css from './pages.css?raw';
import { COLLECTION_SLUGS, en, es, zh, type PageText } from './text';

/**
 * Static pages for search engines and link previews: one per game, one per
 * group and an index, in each language. The app itself routes on the URL hash,
 * which crawlers ignore. scripts/build-pages.mjs writes these into dist/.
 */
export interface SiteConfig {
  /** Absolute site address with a trailing slash, for canonical links and previews. */
  site: string;
  /** Path the site is served from, e.g. "/" or "/pocketarcade/". */
  base: string;
}

type Lang = 'en' | 'es' | 'zh';
const LANGS: Record<Lang, { text: PageText; app: typeof appEn }> = {
  en: { text: en, app: appEn },
  es: { text: es, app: appEs },
  zh: { text: zh, app: appZh },
};
const CODES = Object.keys(LANGS) as Lang[];
const prefix = (lang: Lang) => (lang === 'en' ? '' : `${lang}/`);

export const gamePath = (id: string) => `games/${id}/`;
export const collectionPath = (c: Category) => `collections/${COLLECTION_SLUGS[c]}/`;
const INDEX_PATH = 'games/';

/** Whole sentences up to about the length search results show; cut at a word when that would leave very little. */
export function summary(text: string, max = 155): string {
  let out = '';
  for (const sentence of text.match(/[^.!?。！？]+[.!?。！？]*\s*/g) ?? [text]) {
    if ((out + sentence).trimEnd().length > max) break;
    out += sentence;
  }
  if (out.trim().length >= Math.min(text.trim().length, max / 2)) return out.trim();
  return `${text.slice(0, max - 1).replace(/[\s,;:，；：、]+[^\s，；：、]*$/, '')}…`;
}

interface Page {
  lang: Lang;
  /** Path without the language prefix, the same in every language. */
  path: string;
  title: string;
  description: string;
  image: string;
  schema: object[];
  body: ReactNode;
}

function shell({ site, base }: SiteConfig, page: Page): string {
  const { text } = LANGS[page.lang];
  const url = (lang: Lang) => `${site}${prefix(lang)}${page.path}`;
  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': page.schema }).replace(/</g, '\\u003c');
  return `<!doctype html>${renderToStaticMarkup(
    <html lang={text.htmlLang}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{page.title}</title>
        <meta name="description" content={page.description} />
        <meta name="theme-color" content="#0b1530" />
        <link rel="canonical" href={url(page.lang)} />
        {CODES.map((l) => (
          <link key={l} rel="alternate" hrefLang={LANGS[l].text.htmlLang} href={url(l)} />
        ))}
        <link rel="alternate" hrefLang="x-default" href={url('en')} />
        <link rel="icon" href={`${base}favicon.svg`} type="image/svg+xml" />
        <link rel="apple-touch-icon" href={`${base}icons/apple-touch-icon.png`} />
        <link rel="manifest" href={`${base}manifest.webmanifest`} />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="PocketArcade" />
        <meta property="og:title" content={page.title} />
        <meta property="og:description" content={page.description} />
        <meta property="og:url" content={url(page.lang)} />
        <meta property="og:image" content={`${site}${page.image}`} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:locale" content={text.htmlLang} />
        <meta name="twitter:card" content="summary_large_image" />
        <style dangerouslySetInnerHTML={{ __html: css }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />
      </head>
      <body>
        <header>
          <a className="brand" href={base}>
            <img src={`${base}favicon.svg`} width="32" height="32" alt="" />
            PocketArcade
          </a>
          <nav>
            <a href={`${base}${prefix(page.lang)}${INDEX_PATH}`}>{text.allGames}</a>
            {CODES.filter((l) => l !== page.lang).map((l) => (
              <a key={l} href={`${base}${prefix(l)}${page.path}`} lang={LANGS[l].text.htmlLang} hrefLang={LANGS[l].text.htmlLang}>
                {LANGS[l].text.name}
              </a>
            ))}
          </nav>
        </header>
        <main>{page.body}</main>
        <footer>
          <p>
            {text.about} {text.free}
          </p>
        </footer>
      </body>
    </html>,
  )}`;
}

function Cards({ list, lang, base, level = 3 }: { list: GameMeta[]; lang: Lang; base: string; level?: 2 | 3 }) {
  const Heading = `h${level}` as const;
  return (
    <ul className="cards">
      {list.map((entry) => {
        const g = localized(entry, lang);
        return (
          <li key={g.id}>
            <div className="thumb">{previews[g.id]}</div>
            <div>
              <Heading>
                <a href={`${base}${prefix(lang)}${gamePath(g.id)}`}>{g.title}</a>
              </Heading>
              <p>{summary(g.description, 110)}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function breadcrumb(site: string, lang: Lang, trail: [string, string][]): object {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: trail.map(([name, path], i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name,
      item: `${site}${prefix(lang)}${path}`,
    })),
  };
}

/** Links may arrive as #daily, #daily/<date>, #share/<code> or #challenge/<code>: point the Play button there. */
const linkScript = (g: GameMeta, text: PageText) =>
  `var h=location.hash,a=document.getElementById('play'),m;function go(p,t){a.href=a.href.split('#')[0]+'#/'+p;a.textContent=t}` +
  (g.daily ? `if(m=/^#daily(?:\\/(\\d{4}-\\d\\d-\\d\\d))?$/.exec(h))go('daily/${g.id}'+(m[1]?'/'+m[1]:''),${JSON.stringify(text.playDaily)});` : '') +
  (g.shares ? `if(m=/^#share\\/([\\w-]+)$/.exec(h))go('play/${g.id}/'+m[1],${JSON.stringify(text.playShared)});` : '') +
  (g.challenge ? `if(m=/^#challenge\\/([\\w-]+)$/.exec(h))go('challenge/${g.id}/'+m[1],${JSON.stringify(text.playChallenge)});` : '');

function gamePage(config: SiteConfig, entry: GameMeta, lang: Lang): string {
  const { site, base } = config;
  const { text, app } = LANGS[lang];
  const g = localized(entry, lang);
  const path = gamePath(g.id);
  const collection = text.collections[g.category];
  // Start after this game and wrap, so links spread over the whole group.
  const group = games.filter((x) => inCategory(x, g.category));
  const at = group.findIndex((x) => x.id === g.id);
  const related = [...group.slice(at + 1), ...group.slice(0, at)].slice(0, 6);
  const description = summary(g.description);
  const image = `og/${g.id}.jpg`;
  const twoPlayers = inCategory(entry, 'versus');
  return shell(config, {
    lang,
    path,
    title: text.gameTitle(g.title),
    description,
    image,
    schema: [
      {
        '@type': ['VideoGame', 'WebApplication'],
        name: g.title,
        description,
        url: `${site}${prefix(lang)}${path}`,
        image: `${site}${image}`,
        genre: app.categories[g.category],
        inLanguage: CODES.map((l) => LANGS[l].text.htmlLang),
        applicationCategory: 'GameApplication',
        operatingSystem: 'Any (web browser)',
        gamePlatform: 'Web browser',
        isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      },
      breadcrumb(site, lang, [
        [text.allGames, INDEX_PATH],
        [collection.name, collectionPath(g.category)],
        [g.title, path],
      ]),
    ],
    body: (
      <>
        <p className="crumbs">
          <a href={`${base}${prefix(lang)}${INDEX_PATH}`}>{text.allGames}</a> ›{' '}
          <a href={`${base}${prefix(lang)}${collectionPath(g.category)}`}>{collection.name}</a>
        </p>
        <div className="hero">
          <div>
            <h1>{g.title}</h1>
            <p>{g.description}</p>
            <a id="play" className="play" href={`${base}#/play/${g.id}`}>
              {text.play}
            </a>
            <p className="muted">{text.playHint}</p>
          </div>
          <img src={`${base}shots/${g.id}.jpg`} width={g.width} height={g.height} alt={text.screenshot(g.title)} />
        </div>
        <h2>{text.howTo(g.title)}</h2>
        <ul>
          <li>
            <strong>{text.touch}:</strong> {g.controls.touch}
          </li>
          <li>
            <strong>{text.keyboard}:</strong> {g.controls.keyboard}
          </li>
        </ul>
        {g.variants && (
          <>
            <h2>{entry.variants?.label === 'Difficulty' ? app.difficulty.label : g.variants.label}</h2>
            <ul>
              {g.variants.choices.map((c) => (
                <li key={c.id}>
                  <strong>{app.difficulty[c.id] ?? c.label}:</strong> {c.hint}
                </li>
              ))}
            </ul>
          </>
        )}
        <h2>{text.good}</h2>
        <ul>
          <li>{text.free}</li>
          <li>{text.offline}</li>
          {g.long && <li>{text.saves}</li>}
          {g.daily && <li>{text.daily}</li>}
          {twoPlayers && <li>{text.players}</li>}
        </ul>
        {related.length > 0 && (
          <>
            <h2>{text.moreIn(collection.name)}</h2>
            <Cards list={related} lang={lang} base={base} />
          </>
        )}
        {(g.daily || g.shares || g.challenge) && <script dangerouslySetInnerHTML={{ __html: linkScript(g, text) }} />}
      </>
    ),
  });
}

function collectionPage(config: SiteConfig, category: Category, lang: Lang): string {
  const { text } = LANGS[lang];
  const { name, intro } = text.collections[category];
  const path = collectionPath(category);
  return shell(config, {
    lang,
    path,
    title: `${name} — ${text.collectionSuffix} | PocketArcade`,
    description: summary(`${intro} ${text.free}`),
    image: 'og-image.png',
    schema: [
      breadcrumb(config.site, lang, [
        [text.allGames, INDEX_PATH],
        [name, path],
      ]),
    ],
    body: (
      <>
        <p className="crumbs">
          <a href={`${config.base}${prefix(lang)}${INDEX_PATH}`}>{text.allGames}</a>
        </p>
        <h1>{name}</h1>
        <p>{intro}</p>
        <p>{text.offline}</p>
        <Cards list={games.filter((g) => inCategory(g, category))} lang={lang} base={config.base} level={2} />
      </>
    ),
  });
}

function indexPage(config: SiteConfig, lang: Lang): string {
  const { text } = LANGS[lang];
  return shell(config, {
    lang,
    path: INDEX_PATH,
    title: text.indexTitle(games.length),
    description: summary(text.indexIntro),
    image: 'og-image.png',
    schema: [breadcrumb(config.site, lang, [[text.allGames, INDEX_PATH]])],
    body: (
      <>
        <h1>{text.indexHeading(games.length)}</h1>
        <p>{text.indexIntro}</p>
        {CATEGORIES.map(({ id }) => (
          <section key={id}>
            <h2>
              <a href={`${config.base}${prefix(lang)}${collectionPath(id)}`}>{text.collections[id].name}</a>
            </h2>
            <ul className="links">
              {games
                .filter((g) => inCategory(g, id))
                .map((g) => (
                  <li key={g.id}>
                    <a href={`${config.base}${prefix(lang)}${gamePath(g.id)}`}>{localized(g, lang).title}</a>
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </>
    ),
  });
}

/** Old addresses of renamed games: send visitors, and search engines, to the new page. */
const MOVED = { pong: 'paddle-tour' };
function movedPage({ site, base }: SiteConfig, lang: Lang, to: string): string {
  const path = `${prefix(lang)}${gamePath(to)}`;
  return `<!doctype html><html lang="${LANGS[lang].text.htmlLang}"><meta charset="utf-8"><title>PocketArcade</title><link rel="canonical" href="${site}${path}"/><meta http-equiv="refresh" content="0; url=${base}${path}"><a href="${base}${path}">PocketArcade</a></html>\n`;
}

/** Every file to write, by path relative to the site root. */
export function renderSite(config: SiteConfig): Record<string, string> {
  addMetaText('es', esGames);
  addMetaText('zh', zhGames);
  const files: Record<string, string> = {};
  const paths = [INDEX_PATH, ...CATEGORIES.map((c) => collectionPath(c.id)), ...games.map((g) => gamePath(g.id))];
  for (const lang of CODES) {
    files[`${prefix(lang)}${INDEX_PATH}index.html`] = indexPage(config, lang);
    for (const { id } of CATEGORIES) files[`${prefix(lang)}${collectionPath(id)}index.html`] = collectionPage(config, id, lang);
    for (const g of games) files[`${prefix(lang)}${gamePath(g.id)}index.html`] = gamePage(config, g, lang);
    for (const [from, to] of Object.entries(MOVED)) files[`${prefix(lang)}${gamePath(from)}index.html`] = movedPage(config, lang, to);
  }
  const alternates = (path: string) =>
    CODES
      .map((l) => `<xhtml:link rel="alternate" hreflang="${LANGS[l].text.htmlLang}" href="${config.site}${prefix(l)}${path}"/>`)
      .join('');
  const urls = [
    `<url><loc>${config.site}</loc></url>`,
    ...CODES.flatMap((l) =>
      paths.map((p) => `<url><loc>${config.site}${prefix(l)}${p}</loc>${alternates(p)}</url>`),
    ),
  ];
  files['sitemap.xml'] =
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`;
  files['robots.txt'] = `User-agent: *\nAllow: /\n\nSitemap: ${config.site}sitemap.xml\n`;
  return files;
}
