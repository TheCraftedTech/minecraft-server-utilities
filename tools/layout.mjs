/** Document frame shared by all generated pages: head, header and footer. */
import { iconMarkup } from '../js/core/pixelArt.js';
import { LANGUAGE_CODES, pagePath, PAGES, TOOLS } from '../js/core/site.js';
import de from '../js/i18n/de.js';
import en from '../js/i18n/en.js';
import { LATEST_VERSION, VERSIONS } from '../js/modules/server-properties/versions.js';
import { CARD_URL, LAST_MODIFIED, OWNER, REPOSITORY_URL, SITE_URL } from './site.config.mjs';

export const DICTIONARIES = { de, en };
export const DEFAULT_LANGUAGE = 'en';
const LOCALES = { en: 'en_US', de: 'de_DE' };
const PARAMS = { first: VERSIONS[0], latest: LATEST_VERSION };

export const escapeHtml = (text) =>
  String(text).replace(/[&<>"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char]);

export const urlOf = (language, page) => SITE_URL + pagePath(language, page);
export const absolute = (path) => SITE_URL + path;

const relativeBase = (language, page) => '../'.repeat(pagePath(language, page).split('/').filter(Boolean).length);

/**
 * Helpers bound to one page in one language.
 * `base` leads from the page back to the site root.
 */
export function createContext(language, page, base = relativeBase(language, page)) {
  const dictionary = DICTIONARIES[language];

  /** Plain translated text. */
  const t = (key) => {
    const value = key.split('.').reduce((node, part) => node?.[part], dictionary);
    if (typeof value !== 'string') throw new Error(`missing translation: ${language} ${key}`);
    return value.replace(/\{(\w+)\}/g, (match, name) => PARAMS[name] ?? match);
  };
  /** Translated text, safe to place in HTML. */
  const text = (key) => escapeHtml(t(key));
  /** Element whose text the app replaces on a language change. */
  const tr = (tag, key, attributes = '') => `<${tag}${attributes} data-i18n="${key}">${text(key)}</${tag}>`;
  /** Link to another page of the site; the app keeps it in the active language. */
  const link = (target, content, attributes = '') => {
    const current = target === page ? ' aria-current="page"' : '';
    return `<a${attributes} href="${base}${pagePath(language, target)}" data-page="${target}"${current}>${content}</a>`;
  };

  return { language, page, dictionary, base, t, text, tr, link };
}

const CONTENT_SECURITY_POLICY = `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-src https://thecraftedtech.github.io; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'">`;

// "<" must not appear inside a script element
const jsonScript = (data) =>
  `<script type="application/ld+json">\n${JSON.stringify(data, null, 2).replaceAll('<', '\\u003c')}\n  </script>`;

/** `<head>` of a language page. `structuredData` is a list of schema.org nodes. */
function head(context, structuredData) {
  const { language, page, base, t, text } = context;
  const title = text(`pages.${page}.title`);
  const description = text(`pages.${page}.description`);
  const image = absolute(`assets/social/${page}-${language}.png`);
  const alternates = [
    ...LANGUAGE_CODES.map((code) => [code, urlOf(code, page)]),
    // the root address forwards to the visitor's language
    ['x-default', page === 'home' ? SITE_URL : urlOf(DEFAULT_LANGUAGE, page)],
  ].map(([code, url]) => `<link rel="alternate" hreflang="${code}" href="${url}">`).join('\n  ');

  return `<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  ${CONTENT_SECURITY_POLICY}
  <title>${title}</title>
  <meta name="description" content="${description}">
  <meta name="author" content="${OWNER.name}">
  <meta name="robots" content="index, follow, max-image-preview:large">
  <meta name="theme-color" content="#459ff3">
  <link rel="canonical" href="${urlOf(language, page)}">
  ${alternates}

  <meta property="og:type" content="website">
  <meta property="og:site_name" content="${text('site.name')}">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:url" content="${urlOf(language, page)}">
  <meta property="og:locale" content="${LOCALES[language]}">
  <meta property="og:image" content="${image}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${escapeHtml(t(`pages.${page}.h1`))}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${title}">
  <meta name="twitter:description" content="${description}">
  <meta name="twitter:image" content="${image}">

${icons(base)}
  <link rel="preload" href="${base}assets/fonts/pixel.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="${base}css/styles.css">

  ${jsonScript({ '@context': 'https://schema.org', '@graph': structuredData })}
</head>`;
}

export function icons(base) {
  return `  <link rel="icon" href="${base}assets/icons/favicon.ico" sizes="48x48">
  <link rel="icon" href="${base}assets/icons/favicon.svg" type="image/svg+xml">
  <link rel="icon" href="${base}assets/icons/favicon-48.png" type="image/png" sizes="48x48">
  <link rel="icon" href="${base}assets/icons/icon-192.png" type="image/png" sizes="192x192">
  <link rel="apple-touch-icon" href="${base}assets/icons/apple-touch-icon.png">
  <link rel="manifest" href="${base}site.webmanifest">`;
}

function header(context, hero) {
  const { language, page, base, text, tr, link } = context;
  // the error page has no translated address of its own
  const translated = page in PAGES ? page : 'home';
  const languageLinks = LANGUAGE_CODES.map((code) => {
    const current = code === language ? ' aria-current="true"' : '';
    return `<a href="${base}${pagePath(code, translated)}" lang="${code}" hreflang="${code}"${current}>${code.toUpperCase()}</a>`;
  }).join('\n          ');
  const tools = TOOLS.map((tool) =>
    `<li>${link(tool, `${iconMarkup(PAGES[tool].icon)}${tr('span', `nav.${tool}`)}`)}</li>`).join('\n          ');

  return `<header class="hero">
    <div class="wrap hero-bar">
      ${link('home', `${iconMarkup('logo', { className: 'pixel-icon brand-logo' })}${tr('span', 'site.name')}`, ' class="brand"')}
      <nav id="language-toggle" class="language-toggle" aria-label="${text('app.language')}" data-i18n-label="app.language">
          ${languageLinks}
      </nav>
    </div>
    <nav class="wrap tool-nav" aria-label="${text('nav.label')}" data-i18n-label="nav.label">
      <ul>
          ${tools}
      </ul>
    </nav>
    ${hero}
  </header>`;
}

function footer(context) {
  const { text, tr, link } = context;
  const external = (key, href) => `<li>${tr('a', key, ` href="${href}"`)}</li>`;
  return `<footer class="site-footer">
    <div class="wrap footer-grid">
      <div class="footer-about">
        ${link('home', `${iconMarkup('logo', { className: 'pixel-icon brand-logo' })}${tr('span', 'site.name')}`, ' class="brand"')}
        ${tr('p', 'footer.about')}
        ${tr('p', 'footer.privacy', ' class="footer-note"')}
      </div>
      <nav aria-labelledby="footer-tools">
        ${tr('h2', 'footer.toolsTitle', ' id="footer-tools"')}
        <ul>
          ${TOOLS.map((tool) => `<li>${link(tool, text(`nav.${tool}`), ` data-i18n="nav.${tool}"`)}</li>`).join('\n          ')}
        </ul>
      </nav>
      <nav aria-labelledby="footer-more">
        ${tr('h2', 'footer.moreTitle', ' id="footer-more"')}
        <ul>
          ${external('footer.website', OWNER.url)}
          ${external('footer.projects', `${OWNER.url}projekte/`)}
          <li><a href="https://github.com/${OWNER.name}">GitHub</a></li>
          ${external('footer.source', REPOSITORY_URL)}
          ${external('footer.issue', `${REPOSITORY_URL}/issues`)}
          ${external('footer.wiki', 'https://minecraft.wiki/w/Server.properties')}
        </ul>
      </nav>
      <div class="footer-card">
        <h2>${tr('span', 'footer.builtBy')} <a href="${OWNER.url}">${OWNER.name}</a></h2>
        <!-- Visitenkarte © ${OWNER.name} · ${OWNER.url} -->
        <iframe src="${CARD_URL}" title="${text('footer.cardTitle')}" data-i18n-title="footer.cardTitle" loading="lazy" allow="clipboard-write"></iframe>
      </div>
    </div>
    <div class="wrap footer-bottom">
      <p>© ${LAST_MODIFIED.slice(0, 4)} ${OWNER.name}</p>
      ${tr('p', 'footer.disclaimer')}
    </div>
  </footer>`;
}

/**
 * The error page. GitHub Pages serves it under any unknown address, so its
 * context needs a `base` that starts at the domain root. Kept out of search results.
 */
export function errorDocument(context, { hero, main }) {
  const { language, page, base, text, tr } = context;
  return `<!doctype html>
<!-- Generated by tools/build-pages.mjs. Edit tools/ or js/i18n/, not this file. -->
<html lang="${language}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  ${CONTENT_SECURITY_POLICY}
  <title>${text('notFound.title')}</title>
  <meta name="description" content="${text('notFound.description')}">
  <meta name="robots" content="noindex">
  <meta name="theme-color" content="#459ff3">

${icons(base)}
  <link rel="preload" href="${base}assets/fonts/pixel.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="${base}css/styles.css">
</head>
<body data-page="${page}">
  ${tr('a', 'app.skip', ' class="skip-link" href="#content"')}

  ${header(context, hero)}

  <main id="content" tabindex="-1">
${main}
  </main>

  ${footer(context)}

  <script type="module" src="${base}js/not-found.js"></script>
</body>
</html>
`;
}

/** A complete language page. */
export function document(context, { structuredData, hero, main }) {
  const { language, page, base, tr } = context;
  return `<!doctype html>
<!-- Generated by tools/build-pages.mjs. Edit tools/ or js/i18n/, not this file. -->
<html lang="${language}">
${head(context, structuredData)}
<body data-page="${page}" data-view="start">
  ${tr('a', 'app.skip', ' class="skip-link" href="#content"')}

  ${header(context, hero)}

  <main id="content" tabindex="-1">
${main}
  </main>

  ${footer(context)}

  <!-- ES modules cannot be loaded from file://, so explain that instead of staying on "Loading…". -->
  <script src="${base}js/file-protocol-notice.js"></script>
  <script type="module" src="${base}js/main.js"></script>
</body>
</html>
`;
}
