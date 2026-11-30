/**
 * Content of every static file: the pages per language, the root forwarder,
 * sitemap and web manifest. Pure functions; build-pages.mjs writes the result.
 */
import { iconMarkup } from '../js/core/pixelArt.js';
import { LANGUAGE_CODES, pagePath, PAGES, TOOLS } from '../js/core/site.js';
import { COLORS, STYLES } from '../js/modules/motd/motd.js';
import { absolute, createContext, DEFAULT_LANGUAGE, DICTIONARIES, document, errorDocument, escapeHtml, icons, urlOf } from './layout.mjs';
import { LAST_MODIFIED, OWNER, SITE_URL } from './site.config.mjs';

const entries = (context, key) => Object.keys(key.split('.').reduce((node, part) => node[part], context.dictionary));

// ── Building blocks ────────────────────────────────────────────────────────

function section({ tr }, titleKey, id, body, className = '') {
  return `    <section class="wrap${className}" aria-labelledby="${id}">
      ${tr('h2', titleKey, ` id="${id}"`)}
${body}
    </section>`;
}

function faq(context) {
  const { page, tr } = context;
  const key = `pages.${page}.faq`;
  const items = entries(context, key).map((name) => `      <details class="panel">
        <summary>${tr('h3', `${key}.${name}.q`)}</summary>
        ${tr('p', `${key}.${name}.a`)}
      </details>`).join('\n');
  return section(context, `pages.${page}.faqTitle`, 'faq-title', items, ' faq');
}

function steps(context) {
  const { page, tr } = context;
  const key = `pages.${page}.steps`;
  const items = entries(context, key).map((name) => `        <li class="panel step">
          ${tr('h3', `${key}.${name}.title`)}
          ${tr('p', `${key}.${name}.text`)}
        </li>`).join('\n');
  return section(context, `pages.${page}.stepsTitle`, 'steps-title', `      <ol class="step-grid">\n${items}\n      </ol>`);
}

/** Cards linking to the tools; on tool pages without the current one. */
function toolCards(context, titleKey) {
  const { page, tr, link, text } = context;
  const cards = TOOLS.filter((tool) => tool !== page).map((tool) => `        <li class="panel tool-card">
          ${iconMarkup(PAGES[tool].icon, { className: 'pixel-icon icon-large' })}
          ${tr('h3', `pages.home.tools.${tool}.title`)}
          ${tr('p', `pages.home.tools.${tool}.text`)}
          ${link(tool, text(`pages.home.tools.${tool}.button`), ` class="button button-primary" data-i18n="pages.home.tools.${tool}.button"`)}
        </li>`).join('\n');
  return section(context, titleKey, 'tools-title', `      <ul class="tool-grid">\n${cards}\n      </ul>`, ' tools');
}

const appArea = (className = '') => `    <div id="app" class="wrap${className}">
      <p id="boot-message" class="panel boot">Loading…</p>
      <noscript><p class="panel boot">This tool needs JavaScript. / Dieses Werkzeug benötigt JavaScript.</p></noscript>
    </div>`;

function toolHero({ page, tr, link, text }) {
  return `<div class="wrap hero-body">
      <nav class="breadcrumb" aria-label="${text('nav.breadcrumb')}" data-i18n-label="nav.breadcrumb">
        ${link('home', text('nav.home'), ' data-i18n="nav.home"')}
        <span aria-hidden="true">›</span>
        ${tr('span', `nav.${page}`, ' aria-current="page"')}
      </nav>
      ${tr('h1', `pages.${page}.h1`)}
      ${tr('p', `pages.${page}.subtitle`)}
    </div>`;
}

// ── Structured data ────────────────────────────────────────────────────────

function faqData({ page, language, t, dictionary }) {
  return {
    '@type': 'FAQPage',
    inLanguage: language,
    mainEntity: Object.keys(dictionary.pages[page].faq).map((name) => ({
      '@type': 'Question',
      name: t(`pages.${page}.faq.${name}.q`),
      acceptedAnswer: { '@type': 'Answer', text: t(`pages.${page}.faq.${name}.a`) },
    })),
  };
}

const author = { '@type': 'Person', ...OWNER };

function toolData(context) {
  const { language, page, t } = context;
  const url = urlOf(language, page);
  const main = page === 'colors'
    ? { '@type': 'WebPage', '@id': `${url}#page`, name: t(`pages.${page}.title`), url, description: t(`pages.${page}.description`), inLanguage: language, author }
    : {
        '@type': 'WebApplication',
        '@id': `${url}#app`,
        name: t(`pages.${page}.h1`),
        url,
        description: t(`pages.${page}.description`),
        inLanguage: language,
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Any',
        browserRequirements: 'Requires JavaScript',
        isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
        image: absolute(`assets/social/${page}-${language}.png`),
        author,
      };
  const breadcrumb = {
    '@type': 'BreadcrumbList',
    itemListElement: [['home', t('site.name')], [page, t(`pages.${page}.h1`)]].map(([target, name], index) => ({
      '@type': 'ListItem', position: index + 1, name, item: urlOf(language, target),
    })),
  };
  return [main, breadcrumb, faqData(context)];
}

function homeData(context) {
  const { language, t, dictionary } = context;
  return [
    {
      '@type': 'WebSite',
      '@id': `${urlOf(language, 'home')}#website`,
      name: t('site.name'),
      url: urlOf(language, 'home'),
      description: t('pages.home.description'),
      inLanguage: language,
      image: absolute(`assets/social/home-${language}.png`),
      author,
    },
    {
      '@type': 'ItemList',
      itemListElement: TOOLS.map((tool, index) => ({
        '@type': 'ListItem', position: index + 1, name: t(`pages.home.tools.${tool}.title`), url: urlOf(language, tool),
      })),
    },
    {
      '@type': 'ImageGallery',
      image: Object.keys(dictionary.pages.home.shots).map((name) => absolute(t(`pages.home.shots.${name}.src`))),
    },
    faqData(context),
  ];
}

// ── Pages ──────────────────────────────────────────────────────────────────

function homePage(context) {
  const { tr, text, base, dictionary } = context;
  const hero = `<div class="wrap hero-body hero-home">
      ${tr('h1', 'pages.home.h1')}
      ${tr('p', 'pages.home.subtitle')}
      <ul class="hero-badges">
        ${['free', 'noAccount', 'local'].map((key) => tr('li', `pages.home.badges.${key}`)).join('\n        ')}
      </ul>
    </div>`;

  const featureIcons = { versions: 'advanced', preview: 'motd', simple: 'create', private: 'shield' };
  const features = Object.keys(dictionary.pages.home.features).map((name) => `        <li class="panel feature">
          ${iconMarkup(featureIcons[name], { className: 'pixel-icon icon-large' })}
          ${tr('h3', `pages.home.features.${name}.title`)}
          ${tr('p', `pages.home.features.${name}.text`)}
        </li>`).join('\n');

  const shots = Object.keys(dictionary.pages.home.shots).map((name) => {
    const key = `pages.home.shots.${name}`;
    return `        <figure class="panel shot">
          <img src="${base}${text(`${key}.src`)}" alt="${text(`${key}.alt`)}" width="880" height="560" loading="lazy" decoding="async" data-i18n-src="${key}.src" data-i18n-alt="${key}.alt">
          ${tr('figcaption', `${key}.caption`)}
        </figure>`;
  }).join('\n');

  const main = [
    toolCards(context, 'pages.home.toolsTitle'),
    section(context, 'pages.home.featuresTitle', 'features-title', `      <ul class="feature-grid">\n${features}\n      </ul>`),
    section(context, 'pages.home.shotsTitle', 'shots-title', `      <div class="shot-grid">\n${shots}\n      </div>`),
    faq(context),
  ].join('\n\n');

  return document(context, { structuredData: homeData(context), hero, main });
}

/** A page with an interactive tool above its explanatory content. */
function toolPage(context, appClass) {
  const main = [
    appArea(appClass),
    `    <div class="landing">\n${[steps(context), faq(context), toolCards(context, 'common.toolsTitle')].join('\n\n')}\n    </div>`,
  ].join('\n\n');
  return document(context, { structuredData: toolData(context), hero: toolHero(context), main });
}

function codeTable(context, caption, rows, withHex) {
  const { tr, text } = context;
  const columns = ['sample', 'name', 'code', 'escaped', 'ampersand', ...(withHex ? ['hex'] : [])];
  const copy = (value) => `<td data-column="copy"><code>${escapeHtml(value)}</code> <button type="button" class="button button-small" data-copy="${escapeHtml(value)}" data-i18n="copy.action" hidden>${text('copy.action')}</button></td>`;
  const body = rows.map(({ code, nameKey, style, hex }) => `          <tr>
            <td><span class="code-sample" style="${style}">${tr('span', 'colorPage.sample')}</span></td>
            ${tr('th', nameKey, ' scope="row"')}
            ${copy(`§${code}`)}
            ${copy(`\\u00A7${code}`)}
            ${copy(`&${code}`)}${withHex ? `\n            ${copy(hex)}` : ''}
          </tr>`).join('\n');
  return `      <div class="panel table-wrap" role="region" tabindex="0" aria-label="${text(caption)}" data-i18n-label="${caption}">
        <table class="code-table">
          <thead><tr>${columns.map((column) => tr('th', `colorPage.columns.${column}`, ' scope="col"')).join('')}</tr></thead>
          <tbody>
${body}
          </tbody>
        </table>
      </div>`;
}

const STYLE_CSS = {
  obfuscated: 'filter: blur(2px)',
  bold: 'font-weight: 800',
  strikethrough: 'text-decoration: line-through',
  underline: 'text-decoration: underline',
  italic: 'font-style: italic',
  reset: 'color: #fff',
};

function colorsPage(context) {
  // black and dark blue would be invisible on the dark backdrop
  const backdrop = (code) => (code === '0' || code === '1' ? '; background: #d5d9de' : '');
  const colors = Object.entries(COLORS).map(([code, color]) => ({
    code, nameKey: `motd.colors.${color.name}`, style: `color: ${color.hex}${backdrop(code)}`, hex: color.hex,
  }));
  const styles = Object.entries(STYLES).map(([code, name]) => ({
    code, nameKey: `motd.styles.${name}`, style: STYLE_CSS[name],
  }));
  const main = [
    '    <div id="app" hidden></div>',
    section(context, 'colorPage.colorsTitle', 'colors-title', codeTable(context, 'colorPage.colorsTitle', colors, true), ' codes'),
    section(context, 'colorPage.stylesTitle', 'styles-title', codeTable(context, 'colorPage.stylesTitle', styles, false), ' codes'),
    `    <div class="landing">\n${[faq(context), toolCards(context, 'common.toolsTitle')].join('\n\n')}\n    </div>`,
  ].join('\n\n');
  return document(context, { structuredData: toolData(context), hero: toolHero(context), main });
}

const RENDERERS = {
  home: homePage,
  editor: (context) => toolPage(context, ''),
  motd: (context) => toolPage(context, ' narrow'),
  icon: (context) => toolPage(context, ' narrow'),
  colors: colorsPage,
};

export const renderPage = (language, page) => RENDERERS[page](createContext(language, page));

// ── Error page, root, sitemap, manifest ────────────────────────────────────

/** Pre-rendered in English; js/not-found.js switches to the visitor's language. */
export function renderNotFound() {
  const context = createContext(DEFAULT_LANGUAGE, 'notFound', new URL(SITE_URL).pathname);
  const { tr, text, link } = context;
  const hero = `<div class="wrap hero-body">
      ${tr('h1', 'notFound.h1')}
      ${tr('p', 'notFound.subtitle')}
    </div>`;
  const card = `    <div class="wrap not-found">
      <div class="panel not-found-card">
        ${iconMarkup('missing', { className: 'pixel-icon icon-missing' })}
        ${tr('p', 'notFound.text')}
        ${link('home', text('notFound.button'), ' class="button button-primary" data-i18n="notFound.button"')}
      </div>
    </div>`;
  const main = [card, toolCards(context, 'pages.home.toolsTitle')].join('\n\n');
  return errorDocument(context, { hero, main });
}

/** The bare address: forwards to the visitor's language, with plain links as a fallback. */
export function renderRoot() {
  const english = DICTIONARIES[DEFAULT_LANGUAGE];
  const title = escapeHtml(english.pages.home.title);
  const description = escapeHtml(english.pages.home.description);
  const alternates = [
    ...LANGUAGE_CODES.map((code) => [code, urlOf(code, 'home')]),
    ['x-default', SITE_URL],
  ].map(([code, url]) => `<link rel="alternate" hreflang="${code}" href="${url}">`).join('\n  ');
  return `<!doctype html>
<!-- Generated by tools/build-pages.mjs. Edit tools/ or js/i18n/, not this file. -->
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'none'">
  <title>${title}</title>
  <meta name="description" content="${description}">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:image" content="${absolute('assets/social/home-en.png')}">
  <meta name="twitter:card" content="summary_large_image">
  ${alternates}
${icons('')}
  <link rel="stylesheet" href="css/styles.css">
  <script src="js/redirect.js"></script>
</head>
<body>
  <main class="gateway">
    <h1>${escapeHtml(english.site.name)}</h1>
    <p>${LANGUAGE_CODES.map((code) => `<a class="button button-primary" href="${pagePath(code, 'home')}" hreflang="${code}" lang="${code}">${code === 'de' ? 'Deutsch' : 'English'}</a>`).join(' ')}</p>
  </main>
</body>
</html>
`;
}

export function renderSitemap() {
  const urls = LANGUAGE_CODES.flatMap((language) => Object.keys(PAGES).map((page) => {
    const alternates = [
      ...LANGUAGE_CODES.map((code) => [code, urlOf(code, page)]),
      ['x-default', page === 'home' ? SITE_URL : urlOf(DEFAULT_LANGUAGE, page)],
    ].map(([code, url]) => `    <xhtml:link rel="alternate" hreflang="${code}" href="${url}"/>`);
    const images = page === 'home'
      ? Object.values(DICTIONARIES[language].pages.home.shots).map((shot) => shot.src)
      : [`assets/social/${page}-${language}.png`];
    return `  <url>
    <loc>${urlOf(language, page)}</loc>
    <lastmod>${LAST_MODIFIED}</lastmod>
${alternates.join('\n')}
${images.map((path) => `    <image:image><image:loc>${absolute(path)}</image:loc></image:image>`).join('\n')}
  </url>`;
  }));
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls.join('\n')}
</urlset>
`;
}

export function renderManifest() {
  return `${JSON.stringify({
    name: DICTIONARIES[DEFAULT_LANGUAGE].site.name,
    short_name: 'Server Utilities',
    start_url: './',
    display: 'browser',
    background_color: '#d9efff',
    theme_color: '#459ff3',
    icons: [192, 512].map((size) => ({ src: `assets/icons/icon-${size}.png`, sizes: `${size}x${size}`, type: 'image/png' })),
  }, null, 2)}\n`;
}

/** Every generated file by its path relative to the project root. */
export function renderAll() {
  const pages = LANGUAGE_CODES.flatMap((language) =>
    Object.keys(PAGES).map((page) => [`${pagePath(language, page)}index.html`, renderPage(language, page)]));
  return {
    'index.html': renderRoot(),
    '404.html': renderNotFound(),
    ...Object.fromEntries(pages),
    'sitemap.xml': renderSitemap(),
    'site.webmanifest': renderManifest(),
  };
}
