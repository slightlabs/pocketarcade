import { APP_VERSION, links } from './config';
import { href } from './router';
import { locale, t } from './strings';

export function Footer() {
  return (
    <footer className="site-footer">
      <nav aria-label={t.nav.footer}>
        {/* A real page, so search engines can find every game from here. */}
        <a href={`${import.meta.env.BASE_URL}${locale === 'en' ? '' : `${locale}/`}games/`}>{t.allGames}</a>
        <a href={href.about()}>{t.about}</a>
        <a href={href.about('help')}>{t.footer.help}</a>
        <a href={href.feedback()}>{t.feedback.title}</a>
        <a href={href.about('accessibility')}>{t.footer.accessibility}</a>
        <a href={href.about('privacy')}>{t.footer.privacy}</a>
        <a href={href.licences()}>{t.licences.title}</a>
        {links && (
          <>
            <a href={links.source} rel="noopener">{t.footer.source}</a>
            <a href={links.docs} rel="noopener">{t.footer.docs}</a>
            <a href={links.releases} rel="noopener">{t.footer.releases}</a>
          </>
        )}
        <a href={href.about('support')}>{t.footer.sponsor}</a>
      </nav>
      <p className="muted small">
        {t.appName} v{APP_VERSION} · {t.footer.tagline}
      </p>
    </footer>
  );
}
