/**
 * Template of the static files that search engines read: one HTML page per
 * language, sitemap and web manifest. Pure functions; build-pages.mjs writes them.
 */
import { iconMarkup } from '../js/core/pixelArt.js';
import de from '../js/i18n/de.js';
import en from '../js/i18n/en.js';
import { VERSIONS, LATEST_VERSION } from '../js/modules/server-properties/versions.js';

export const SITE_URL = 'https://thecraftedtech.github.io/mc-server-editor/';
const AUTHOR = { name: 'TheCraftedTech', url: 'https://thecraftedtech.github.io/' };
const REPOSITORY = 'https://github.com/TheCraftedTech/mc-server-editor';
const CARD_URL = 'https://thecraftedtech.github.io/business-card.html?powered';
/** Change when the content of the pages changes noticeably. */
const LAST_MODIFIED = '2026-11-30';

/** `path` is relative to the site root; `base` leads from the page back to it. */
export const LANGUAGES = {
  en: { dictionary: en, path: '', base: '', file: 'index.html', locale: 'en_US' },
  de: { dictionary: de, path: 'de/', base: '../', file: 'de/index.html', locale: 'de_DE' },
};
const DEFAULT_LANGUAGE = 'en';

const PARAMS = { first: VERSIONS[0], latest: LATEST_VERSION };

const escapeHtml = (text) => text.replace(/[&<>"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char]);

function translator(dictionary) {
  return (key) => {
    const text = key.split('.').reduce((node, part) => node?.[part], dictionary);
    if (typeof text !== 'string') throw new Error(`missing translation: ${key}`);
    return text.replace(/\{(\w+)\}/g, (match, name) => PARAMS[name] ?? match);
  };
}

const urlOf = (language) => SITE_URL + LANGUAGES[language].path;
const absolute = (path) => SITE_URL + path;

function structuredData(language, t) {
  const { dictionary } = LANGUAGES[language];
  const data = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        '@id': `${urlOf(language)}#app`,
        name: t('app.documentTitle'),
        url: urlOf(language),
        description: t('app.metaDescription'),
        inLanguage: language,
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Any',
        browserRequirements: 'Requires JavaScript',
        isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
        image: absolute(`assets/og-image-${language}.png`),
        screenshot: Object.keys(dictionary.landing.shots).map((name) => absolute(t(`landing.shots.${name}.src`))),
        featureList: Object.keys(dictionary.landing.features).map((name) => t(`landing.features.${name}.title`)),
        author: { '@type': 'Person', ...AUTHOR },
      },
      {
        '@type': 'FAQPage',
        inLanguage: language,
        mainEntity: Object.keys(dictionary.landing.faq).map((name) => ({
          '@type': 'Question',
          name: t(`landing.faq.${name}.q`),
          acceptedAnswer: { '@type': 'Answer', text: t(`landing.faq.${name}.a`) },
        })),
      },
    ],
  };
  // "<" must not appear inside a script element
  return JSON.stringify(data, null, 2).replaceAll('<', '\\u003c');
}

export function renderPage(language) {
  const { dictionary, base, locale } = LANGUAGES[language];
  const t = translator(dictionary);
  const text = (key) => escapeHtml(t(key));
  /** Element whose text the app replaces on a language change. */
  const tr = (tag, key, attributes = '') => `<${tag}${attributes} data-i18n="${key}">${text(key)}</${tag}>`;
  const title = text('app.documentTitle');
  const description = text('app.metaDescription');
  const ogImage = absolute(`assets/og-image-${language}.png`);

  const alternates = [
    ...Object.keys(LANGUAGES).map((code) => `<link rel="alternate" hreflang="${code}" href="${urlOf(code)}">`),
    `<link rel="alternate" hreflang="x-default" href="${urlOf(DEFAULT_LANGUAGE)}">`,
  ].join('\n  ');

  const languageLinks = Object.entries(LANGUAGES).map(([code, target]) => {
    const href = `${base}${target.path}` || './';
    const current = code === language ? ' aria-current="true"' : '';
    return `<a href="${href}" lang="${code}" hreflang="${code}"${current}>${code.toUpperCase()}</a>`;
  }).join('\n          ');

  const featureIcons = { versions: 'advanced', motd: 'motd', icon: 'icon', private: 'shield' };
  const features = Object.keys(dictionary.landing.features).map((name) => `
          <li class="panel feature">
            ${iconMarkup(featureIcons[name], { className: 'pixel-icon icon-large' })}
            ${tr('h3', `landing.features.${name}.title`)}
            ${tr('p', `landing.features.${name}.text`)}
          </li>`).join('');

  const shots = Object.keys(dictionary.landing.shots).map((name) => `
          <figure class="panel shot">
            <img src="${base}${text(`landing.shots.${name}.src`)}" alt="${text(`landing.shots.${name}.alt`)}" width="880" height="560" loading="lazy" decoding="async" data-i18n-src="landing.shots.${name}.src" data-i18n-alt="landing.shots.${name}.alt">
            ${tr('figcaption', `landing.shots.${name}.caption`)}
          </figure>`).join('');

  const steps = Object.keys(dictionary.landing.steps).map((name) => `
          <li class="panel step">
            ${tr('h3', `landing.steps.${name}.title`)}
            ${tr('p', `landing.steps.${name}.text`)}
          </li>`).join('');

  const faq = Object.keys(dictionary.landing.faq).map((name) => `
          <details class="panel">
            <summary>${tr('h3', `landing.faq.${name}.q`)}</summary>
            ${tr('p', `landing.faq.${name}.a`)}
          </details>`).join('');

  return `<!doctype html>
<!-- Generated by tools/build-pages.mjs. Edit that tool or js/i18n/, not this file. -->
<html lang="${language}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-src https://thecraftedtech.github.io; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'">
  <title>${title}</title>
  <meta name="description" content="${description}">
  <meta name="author" content="${AUTHOR.name}">
  <meta name="robots" content="index, follow, max-image-preview:large">
  <meta name="theme-color" content="#5faa3a">
  <link rel="canonical" href="${urlOf(language)}">
  ${alternates}

  <meta property="og:type" content="website">
  <meta property="og:site_name" content="${AUTHOR.name}">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:url" content="${urlOf(language)}">
  <meta property="og:locale" content="${locale}">
  <meta property="og:image" content="${ogImage}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${text('landing.shots.motd.alt')}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${title}">
  <meta name="twitter:description" content="${description}">
  <meta name="twitter:image" content="${ogImage}">

  <link rel="icon" href="${base}assets/icons/favicon.ico" sizes="48x48">
  <link rel="icon" href="${base}assets/icons/favicon.svg" type="image/svg+xml">
  <link rel="icon" href="${base}assets/icons/favicon-48.png" type="image/png" sizes="48x48">
  <link rel="icon" href="${base}assets/icons/icon-192.png" type="image/png" sizes="192x192">
  <link rel="apple-touch-icon" href="${base}assets/icons/apple-touch-icon.png">
  <link rel="manifest" href="${base}site.webmanifest">
  <link rel="preload" href="${base}assets/fonts/pixel.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="${base}css/styles.css">

  <script type="application/ld+json">
${structuredData(language, t)}
  </script>
</head>
<body data-view="start">
  <a class="skip-link" href="#app" data-i18n="app.skip">${text('app.skip')}</a>

  <header class="hero">
    <div class="wrap hero-bar">
      <div class="brand">
        ${iconMarkup('logo', { className: 'pixel-icon brand-logo' })}
        ${tr('span', 'app.brand')}
      </div>
      <nav id="language-toggle" class="language-toggle" aria-label="${text('app.language')}">
          ${languageLinks}
      </nav>
    </div>
    <div class="wrap hero-body">
      ${tr('h1', 'hero.title')}
      ${tr('p', 'hero.subtitle')}
      <ul class="hero-badges">
        ${['free', 'noAccount', 'local'].map((key) => tr('li', `hero.${key}`)).join('\n        ')}
      </ul>
    </div>
  </header>

  <main>
    <div id="app" class="wrap" tabindex="-1">
      <p id="boot-message" class="panel boot">Loading…</p>
      <noscript><p class="panel boot">This editor needs JavaScript. / Dieser Editor benötigt JavaScript.</p></noscript>
    </div>

    <div class="landing">
      <section class="wrap" aria-labelledby="features-title">
        ${tr('h2', 'landing.featuresTitle', ' id="features-title"')}
        <ul class="feature-grid">${features}
        </ul>
      </section>

      <section class="wrap" aria-labelledby="shots-title">
        ${tr('h2', 'landing.shotsTitle', ' id="shots-title"')}
        <div class="shot-grid">${shots}
        </div>
      </section>

      <section class="wrap" aria-labelledby="steps-title">
        ${tr('h2', 'landing.stepsTitle', ' id="steps-title"')}
        <ol class="step-grid">${steps}
        </ol>
      </section>

      <section class="wrap faq" aria-labelledby="faq-title">
        ${tr('h2', 'landing.faqTitle', ' id="faq-title"')}${faq}
      </section>
    </div>
  </main>

  <footer class="site-footer">
    <div class="wrap footer-grid">
      <div class="footer-about">
        <div class="brand">
          ${iconMarkup('logo', { className: 'pixel-icon brand-logo' })}
          ${tr('span', 'app.brand')}
        </div>
        ${tr('p', 'footer.about')}
        ${tr('p', 'footer.privacy', ' class="footer-note"')}
      </div>
      <nav aria-labelledby="footer-tool">
        ${tr('h2', 'footer.toolTitle', ' id="footer-tool"')}
        <ul>
          <li>${tr('a', 'footer.source', ` href="${REPOSITORY}"`)}</li>
          <li>${tr('a', 'footer.issue', ` href="${REPOSITORY}/issues"`)}</li>
          <li>${tr('a', 'footer.wiki', ' href="https://minecraft.wiki/w/Server.properties" rel="noopener"')}</li>
        </ul>
      </nav>
      <nav aria-labelledby="footer-more">
        ${tr('h2', 'footer.moreTitle', ' id="footer-more"')}
        <ul>
          <li>${tr('a', 'footer.website', ` href="${AUTHOR.url}"`)}</li>
          <li>${tr('a', 'footer.projects', ` href="${AUTHOR.url}projekte/"`)}</li>
          <li><a href="https://github.com/TheCraftedTech">GitHub</a></li>
        </ul>
      </nav>
      <div class="footer-card">
        <h2>${tr('span', 'footer.builtBy')} <a href="${AUTHOR.url}">${AUTHOR.name}</a></h2>
        <!-- Visitenkarte © TheCraftedTech · ${AUTHOR.url} -->
        <iframe src="${CARD_URL}" title="${text('footer.cardTitle')}" data-i18n-title="footer.cardTitle" loading="lazy" allow="clipboard-write"></iframe>
      </div>
    </div>
    <div class="wrap footer-bottom">
      <p>© ${LAST_MODIFIED.slice(0, 4)} ${AUTHOR.name}</p>
      ${tr('p', 'footer.disclaimer')}
    </div>
  </footer>

  <!-- ES modules cannot be loaded from file://, so explain that instead of staying on "Loading…". -->
  <script src="${base}js/file-protocol-notice.js"></script>
  <script type="module" src="${base}js/main.js"></script>
</body>
</html>
`;
}

export function renderSitemap() {
  const entries = Object.entries(LANGUAGES).map(([language, { dictionary }]) => {
    const alternates = [
      ...Object.keys(LANGUAGES).map((code) => [code, urlOf(code)]),
      ['x-default', urlOf(DEFAULT_LANGUAGE)],
    ].map(([code, url]) => `    <xhtml:link rel="alternate" hreflang="${code}" href="${url}"/>`);
    const images = Object.values(dictionary.landing.shots)
      .map((shot) => `    <image:image><image:loc>${absolute(shot.src)}</image:loc></image:image>`);
    return `  <url>
    <loc>${urlOf(language)}</loc>
    <lastmod>${LAST_MODIFIED}</lastmod>
${alternates.join('\n')}
${images.join('\n')}
  </url>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${entries.join('\n')}
</urlset>
`;
}

export function renderManifest() {
  return `${JSON.stringify({
    name: en.app.documentTitle,
    short_name: 'Server Editor',
    start_url: './',
    display: 'browser',
    background_color: '#d9efff',
    theme_color: '#5faa3a',
    icons: [192, 512].map((size) => ({ src: `assets/icons/icon-${size}.png`, sizes: `${size}x${size}`, type: 'image/png' })),
  }, null, 2)}\n`;
}

/** Every generated file by its path relative to the project root. */
export function renderAll() {
  return {
    ...Object.fromEntries(Object.entries(LANGUAGES).map(([language, { file }]) => [file, renderPage(language)])),
    'sitemap.xml': renderSitemap(),
    'site.webmanifest': renderManifest(),
  };
}
